import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
} from "~/lib/api/helpers";
import { hashPhone, normalizePhone } from "~/lib/contacts";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// GET /api/users/search?q=... — find registered Evenly users by name or phone.
// Phone numbers are matched exactly against a one-way hash (the DB never holds
// raw phone numbers), so partial phone search is intentionally unsupported.
export async function GET(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return jsonOk([]);

  const db = getAdminClient();
  const digits = q.replace(/\D/g, "");

  if (digits.length >= 8) {
    if (!process.env.CONTACT_HASH_SECRET) {
      return jsonError(
        "Phone lookup needs CONTACT_HASH_SECRET to be configured.",
        503,
        "not_configured",
      );
    }
    const phone = normalizePhone(q);
    if (!phone) return jsonError("Invalid phone number.");
    const { data, error } = await db
      .from("profiles")
      .select("id, full_name, avatar_url, upi_vpa, phone_verified")
      .eq("phone_hash", hashPhone(phone))
      .neq("id", auth.user.id)
      .limit(5);
    if (error) return jsonError(error.message, 500, "db_error");
    return jsonOk(data ?? []);
  }

  const { data, error } = await db
    .from("profiles")
    .select("id, full_name, avatar_url, upi_vpa, phone_verified")
    .ilike("full_name", `%${q.replace(/[%_]/g, "")}%`)
    .neq("id", auth.user.id)
    .limit(20);

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data ?? []);
}
