import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import { hashPhone, normalizePhone } from "~/lib/contacts";

// GET /api/users - the signed-in user's profile
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const fallback = { id: auth.user.id, email: (auth.user as { email?: string }).email ?? null, full_name: "You", upi_vpa: null, phone: null };
  if (!isSupabaseAdminConfigured()) {
    return jsonOk(fallback);
  }

  try {
    const db = getAdminClient();
    const { data, error } = await db
      .from("profiles")
      .select("*")
      .eq("id", auth.user.id)
      .maybeSingle();

    if (error) return jsonOk(fallback);
    return jsonOk(data ?? fallback);
  } catch {
    return jsonOk(fallback);
  }
}

// DELETE /api/users - delete the signed-in user's account (profile + auth user)
export async function DELETE() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk({ deleted: true, localOnly: true });

  try {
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
  } catch {
    return jsonOk({ deleted: true, localOnly: true });
  }
}

// POST /api/users - update the signed-in user's profile
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const local = {
    id: auth.user.id,
    full_name: asString(body.fullName ?? body.full_name) ?? null,
    phone: asString(body.phone) ?? null,
    upi_vpa: asString(body.upiVpa ?? body.upi_vpa) ?? null,
    localOnly: true,
  };
  if (!isSupabaseAdminConfigured()) return jsonOk(local);
  try {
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
      try { patch.phone = phone; patch.phone_hash = hashPhone(phone); } catch { /* skip hash */ }
    }
    if (Object.keys(patch).length === 0) return jsonOk(local);
    const db = getAdminClient();
    const { data, error } = await db.from("profiles").update(patch).eq("id", auth.user.id).select("*").single();
    if (error) return jsonOk(local);
    return jsonOk(data ?? local);
  } catch {
    return jsonOk(local);
  }
}