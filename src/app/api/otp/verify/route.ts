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
import { hashOtp, hashPhone, normalizePhone } from "~/lib/contacts";

// POST /api/otp/verify — verify an OTP; marks the caller's phone verified
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  const phone = normalizePhone(body?.phone);
  const code = asString(body?.code);
  if (!phone || !code) return jsonError("Phone and code are required.");

  const db = getAdminClient();
  const { data: row, error } = await db
    .from("otp_codes")
    .select("*")
    .eq("phone", phone)
    .eq("consumed", false)
    .gte("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return jsonError(error.message, 500, "db_error");
  if (!row) return jsonError("No valid OTP. Request a new code.", 400, "no_otp");

  if (row.attempts >= 5) {
    return jsonError("Too many attempts. Request a new code.", 429, "too_many_attempts");
  }

  await db
    .from("otp_codes")
    .update({ attempts: row.attempts + 1 })
    .eq("id", row.id);

  if (row.code_hash !== hashOtp(phone, code)) {
    return jsonError("Incorrect code.", 400, "invalid_code");
  }

  await db.from("otp_codes").update({ consumed: true }).eq("id", row.id);

  // Persist the verified phone on the caller's profile.
  try {
    await db
      .from("profiles")
      .update({
        phone,
        phone_hash: hashPhone(phone),
        phone_verified: true,
      })
      .eq("id", auth.user.id);
  } catch {
    // If the hash secret is missing we still verified the OTP, but log it.
    console.warn("[evenly][otp] phone verified but phone_hash not stored");
  }

  return jsonOk({ verified: true });
}
