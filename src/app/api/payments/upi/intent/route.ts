import crypto from "node:crypto";
import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { loadBillDetail, participantForViewer } from "~/lib/bills";
import { buildUpiUri, isValidVpa } from "~/lib/payments/upi";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// POST /api/payments/upi/intent
// Creates a UPI payment intent for the caller's share of a bill and returns a
// real `upi://pay` deep link. The intent is NOT marked paid here — only a
// verified provider webhook can do that.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  const billId = asString(body?.billId);
  if (!billId) return jsonError("billId is required.");

  const detail = await loadBillDetail(billId);
  if (!detail) return jsonError("Bill not found.", 404, "not_found");
  if (detail.bill.owner_id === auth.user.id) {
    return jsonError(
      "You paid this bill, so there is nothing for you to settle.",
      400,
      "owner_cannot_settle",
    );
  }

  const participant = participantForViewer(detail, auth.user.id);
  if (!participant) {
    return jsonError("You are not a participant on this bill.", 403, "forbidden");
  }

  const outstanding = participant.share_minor - participant.settled_minor;
  if (outstanding <= 0) {
    return jsonError("Your share is already settled.", 400, "already_settled");
  }

  const requested =
    typeof body?.amountMinor === "number"
      ? Math.round(body.amountMinor)
      : outstanding;
  if (!Number.isFinite(requested) || requested <= 0) {
    return jsonError("A positive amount is required.");
  }
  if (requested > outstanding) {
    return jsonError(
      "Amount is more than your outstanding share.",
      400,
      "amount_exceeds_share",
    );
  }

  const db = getAdminClient();
  const { data: owner } = await db
    .from("profiles")
    .select("id, full_name, upi_vpa")
    .eq("id", detail.bill.owner_id)
    .maybeSingle();

  const payeeVpa = owner?.upi_vpa ?? null;
  if (!payeeVpa || !isValidVpa(payeeVpa)) {
    return jsonError(
      "The bill owner has not added a valid UPI ID yet, so UPI settlement is unavailable. Ask them to add it in their profile.",
      409,
      "payee_vpa_missing",
    );
  }

  const reference = `EV${Date.now().toString(36).toUpperCase()}${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  const upiUri = buildUpiUri({
    payeeVpa,
    payeeName: owner?.full_name ?? "Evenly user",
    amountMinor: requested,
    note: detail.bill.merchant_name ?? "Evenly bill",
    reference,
  });

  const { data: intent, error } = await db
    .from("payment_intents")
    .insert({
      user_id: auth.user.id,
      bill_id: billId,
      bill_participant_id: participant.id,
      amount_minor: requested,
      method: "upi",
      provider: process.env.UPI_PROVIDER ?? "upi-deeplink",
      provider_ref: reference,
      upi_vpa: payeeVpa,
      status: "created",
      idempotency_key: `bill:${billId}:user:${auth.user.id}:${requested}`,
    })
    .select("*")
    .single();

  if (error) {
    // A repeated tap reuses the same open intent instead of stacking them up.
    if (error.code === "23505") {
      const { data: existing } = await db
        .from("payment_intents")
        .select("*")
        .eq(
          "idempotency_key",
          `bill:${billId}:user:${auth.user.id}:${requested}`,
        )
        .maybeSingle();
      if (existing) {
        return jsonOk({
          intent: existing,
          upiUri,
          paymentLink: upiUri,
          verification: "webhook",
          providerConfigured: Boolean(process.env.UPI_PROVIDER),
        });
      }
    }
    return jsonError(error.message, 500, "db_error");
  }

  return jsonOk(
    {
      intent,
      upiUri,
      paymentLink: upiUri,
      verification: "webhook",
      providerConfigured: Boolean(process.env.UPI_PROVIDER),
      note: "The payment is confirmed only after the UPI provider webhook verifies it.",
    },
    201,
  );
}
