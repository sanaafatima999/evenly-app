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
import { generateOtp, hashOtp, normalizePhone } from "~/lib/contacts";

const OTP_TTL_SECONDS = 300;
const MAX_PER_WINDOW = 5;
const WINDOW_MINUTES = 10;

// POST /api/otp/request — issue an OTP
// Dev mode: the code is written to the server logs only. Wire an SMS provider
// (MSG91/Twilio) later by reading SMS_PROVIDER/SMS_API_KEY here.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  const phone = normalizePhone(body?.phone);
  if (!phone) return jsonError("A valid phone number is required.");

  const db = getAdminClient();

  // Simple abuse guard: cap requests per phone per window.
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const { count } = await db
    .from("otp_codes")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", since);

  if ((count ?? 0) >= MAX_PER_WINDOW) {
    return jsonError("Too many OTP requests. Try again later.", 429, "rate_limited");
  }

  const code = generateOtp();
  const codeHash = hashOtp(phone, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();

  const { error } = await db.from("otp_codes").insert({
    phone,
    code_hash: codeHash,
    expires_at: expiresAt,
  });
  if (error) return jsonError(error.message, 500, "db_error");

  // ── Dev OTP delivery ──────────────────────────────────────────────────────
  // TODO(prod): send via an SMS provider and remove console logging.
  console.info(`[evenly][otp] ${phone} → ${code} (expires in ${OTP_TTL_SECONDS}s)`);

  return jsonOk({ sent: true, expiresIn: OTP_TTL_SECONDS });
}
