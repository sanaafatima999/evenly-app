import crypto from "node:crypto";

/**
 * Normalize a phone number to a comparable E.164-ish form.
 * Keeps a leading "+" and digits only; requires 8–15 digits.
 */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const hasPlus = raw.trim().startsWith("+");
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return (hasPlus ? "+" : "") + digits;
}

/**
 * One-way HMAC of a phone number for storage/matching. Requires
 * CONTACT_HASH_SECRET to be set; throws otherwise so we never store raw
 * contact numbers by accident.
 */
export function hashPhone(phone: string): string {
  const secret = process.env.CONTACT_HASH_SECRET;
  if (!secret) {
    throw new Error(
      "CONTACT_HASH_SECRET is not configured — cannot hash contact numbers.",
    );
  }
  return crypto.createHmac("sha256", secret).update(phone).digest("hex");
}

export function last4(phone: string): string {
  return phone.replace(/\D/g, "").slice(-4);
}

/** Deterministic, non-guessable OTP hash bound to the phone number. */
export function hashOtp(phone: string, code: string): string {
  const secret = process.env.CONTACT_HASH_SECRET ?? "evenly-otp";
  return crypto
    .createHmac("sha256", secret)
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function generateOtp(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}
