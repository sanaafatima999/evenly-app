import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import { hashPhone, normalizePhone } from "~/lib/contacts";

// GET /api/users — the signed-in user's profile
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) {
    return jsonOk({ id: auth.user.id, email: (auth.user as { email?: string }).email ?? null, full_name: "You", upi_vpa: null, phone: null });
  }

  const db = getAdminClient();
  const { data, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}

// DELETE /api/users — delete the signed-in user's account (profile + auth user)
export async function DELETE() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk({ deleted: true, localOnly: true });

  const db = getAdminClient();
  const userId = auth.user.id;

  // Best-effort cleanup of app data; ignore missing tables/rows.
  const tables = ["contacts", "notifications", "settlements", "expenses", "group_members", "groups"];
  for (const table of tables) {
    try {
      await db.from(table).delete().or(`owner_id.eq.${userId},user_id.eq.${userId},payer_id.eq.${userId},payee_id.eq.${userId}`);
    } catch {
      // ignore
    }
  }
  await db.from("profiles").delete().eq("id", userId);

  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) return jsonError(error.message, 500, "delete_failed");

  return jsonOk({ deleted: true });
}

// POST /api/users — update the signed-in user's profile
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) {
    const body = await readJson<Record<string, unknown>>(request);
    return jsonOk({ id: auth.user.id, full_name: asString(body?.fullName ?? body?.full_name) ?? null, phone: asString(body?.phone) ?? null, upi_vpa: asString(body?.upiVpa ?? body?.upi_vpa) ?? null, localOnly: true });
  }

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const patch: Record<string, unknown> = {};

  const fullName = asString(body.fullName ?? body.full_name);
  if (fullName) patch.full_name = fullName;

  const avatar = asString(body.avatarUrl ?? body.avatar_url);
  if (avatar !== null) patch.avatar_url = avatar;

  const upi = asString(body.upiVpa ?? body.upi_vpa);
  if (upi !== null) patch.upi_vpa = upi;

  const phoneRaw = body.phone;
  if (phoneRaw !== undefined && phoneRaw !== null && phoneRaw !== "") {
    const phone = normalizePhone(phoneRaw);
    if (!phone) return jsonError("Invalid phone number.");
    try {
      patch.phone = phone;
      patch.phone_hash = hashPhone(phone);
    } catch {
      return jsonError(
        "CONTACT_HASH_SECRET is not configured.",
        503,
        "not_configured",
      );
    }
  }

  if (Object.keys(patch).length === 0) {
    return jsonError("No fields to update.");
  }

  const db = getAdminClient();
  const { data, error } = await db
    .from("profiles")
    .update(patch)
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return jsonError(
        "This phone number is already linked to another account.",
        409,
        "duplicate_phone",
      );
    }
    return jsonError(error.message, 500, "db_error");
  }

  return jsonOk(data);
}
