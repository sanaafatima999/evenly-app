import crypto from "node:crypto";
import { ConfigError } from "~/lib/config-error";

/**
 * UPI utilities.
 *
 * What we can legitimately do without a PSP partnership:
 *   * Build a standards-compliant UPI deep link / QR payload (`upi://pay?...`)
 *     that opens any UPI app and pre-fills the payee, amount and reference.
 *
 * What we cannot do without a PSP:
 *   * Learn whether that payment actually succeeded. That requires a signed
 *     provider webhook or a server-to-server status API. Until one is
 *     configured, a UPI intent stays `created` and nothing is marked settled.
 */

export interface UpiIntentInput {
  payeeVpa: string;
  payeeName?: string | null;
  amountMinor: number;
  note?: string | null;
  /** Our own reference, echoed back by the PSP on confirmation. */
  reference: string;
}

const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,60}@[a-zA-Z]{2,30}$/;

export function isValidVpa(vpa: string): boolean {
  return VPA_PATTERN.test(vpa.trim());
}

/** Build a UPI deep link. Amount is fixed in rupees with 2 decimals. */
export function buildUpiUri(input: UpiIntentInput): string {
  if (!isValidVpa(input.payeeVpa)) {
    throw new ConfigError(
      "The recipient has not added a valid UPI ID yet.",
      "invalid_vpa",
      400,
    );
  }
  if (!Number.isFinite(input.amountMinor) || input.amountMinor <= 0) {
    throw new ConfigError("Invalid amount.", "invalid_amount", 400);
  }

  const params = new URLSearchParams({
    pa: input.payeeVpa.trim(),
    pn: (input.payeeName ?? "Evenly user").slice(0, 50),
    am: (input.amountMinor / 100).toFixed(2),
    cu: "INR",
    tn: (input.note ?? "Evenly settlement").slice(0, 50),
    tr: input.reference,
  });

  return `upi://pay?${params.toString()}`;
}

export function isUpiConfigured(): boolean {
  return Boolean(process.env.UPI_PROVIDER && process.env.UPI_WEBHOOK_SECRET);
}

/**
 * Verify a provider webhook signature. Providers differ in header name and
 * payload format; this helper implements the common HMAC-SHA256(rawBody)
 * scheme. Each adapter should map its own header before calling this.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
  secret = process.env.UPI_WEBHOOK_SECRET,
): boolean {
  if (!secret || !signature) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
