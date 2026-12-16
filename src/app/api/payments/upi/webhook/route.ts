import { NextResponse } from "next/server";
import { postTransaction } from "~/lib/ledger";
import { verifyWebhookSignature } from "~/lib/payments/upi";
import { getAdminClient } from "~/lib/supabase/admin";

/**
 * POST /api/payments/upi/webhook
 *
 * The ONLY place a UPI payment becomes `captured`. The raw body is verified
 * against UPI_WEBHOOK_SECRET with HMAC-SHA256 before anything is trusted.
 *
 * Expected payload (adapt the mapping when a real PSP is connected):
 *   { "reference": "EV...", "status": "captured" | "failed",
 *     "providerRef": "...", "amountMinor": 12345 }
 */
export async function POST(request: Request) {
  const secret = process.env.UPI_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      {
        error: {
          message:
            "UPI webhooks are not configured. Set UPI_WEBHOOK_SECRET to enable payment confirmation.",
          code: "not_configured",
        },
      },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-upi-signature") ??
    request.headers.get("x-webhook-signature") ??
    request.headers.get("x-razorpay-signature");

  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: { message: "Invalid signature.", code: "invalid_signature" } },
      { status: 401 },
    );
  }

  let payload: {
    reference?: string;
    status?: string;
    providerRef?: string;
    amountMinor?: number;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: { message: "Invalid JSON.", code: "invalid_json" } },
      { status: 400 },
    );
  }

  const reference = payload.reference?.trim();
  const status = payload.status;
  if (!reference || !status) {
    return NextResponse.json(
      { error: { message: "reference and status are required." } },
      { status: 400 },
    );
  }

  const db = getAdminClient();
  const { data: intent } = await db
    .from("payment_intents")
    .select("*")
    .eq("provider_ref", reference)
    .maybeSingle();

  if (!intent) {
    return NextResponse.json(
      { error: { message: "Unknown payment reference.", code: "not_found" } },
      { status: 404 },
    );
  }

  if (status !== "captured") {
    if (intent.status !== "captured") {
      await db
        .from("payment_intents")
        .update({ status: status === "failed" ? "failed" : "pending" })
        .eq("id", intent.id);
    }
    return NextResponse.json({ data: { received: true, status } });
  }

  if (intent.status === "captured") {
    return NextResponse.json({ data: { received: true, duplicate: true } });
  }

  const amountMinor = Number(intent.amount_minor);
  if (
    typeof payload.amountMinor === "number" &&
    Math.round(payload.amountMinor) !== amountMinor
  ) {
    return NextResponse.json(
      {
        error: {
          message: "Amount does not match the payment intent.",
          code: "amount_mismatch",
        },
      },
      { status: 400 },
    );
  }

  // Atomically claim the intent so a duplicate webhook cannot double-credit.
  const { data: claimed } = await db
    .from("payment_intents")
    .update({
      status: "captured",
      provider_ref: payload.providerRef ?? intent.provider_ref,
    })
    .eq("id", intent.id)
    .in("status", ["created", "pending"])
    .select("id")
    .maybeSingle();

  if (!claimed) {
    return NextResponse.json({ data: { received: true, duplicate: true } });
  }

  try {
    const { data: bill } = await db
      .from("bills")
      .select("*")
      .eq("id", intent.bill_id)
      .maybeSingle();

    if (!bill) throw new Error("Bill not found for payment intent.");

    const tx = await postTransaction({
      payerId: intent.user_id as string,
      payeeId: bill.owner_id as string,
      amountMinor,
      method: "upi",
      description: bill.merchant_name
        ? `UPI settlement · ${bill.merchant_name}`
        : "UPI settlement",
      idempotencyKey: `upi-intent:${intent.id}`,
      groupId: bill.group_id ?? null,
    });

    // Update the participant's settled amount.
    const { data: participant } = await db
      .from("bill_participants")
      .select("*")
      .eq("id", intent.bill_participant_id)
      .maybeSingle();

    if (participant) {
      const newSettled = Number(participant.settled_minor) + amountMinor;
      await db
        .from("bill_participants")
        .update({
          settled_minor: newSettled,
          status: newSettled >= Number(participant.share_minor) ? "paid" : "partial",
        })
        .eq("id", participant.id);
    }

    // Update the matching expense split so balances reflect the payment.
    if (bill.expense_id) {
      const { data: split } = await db
        .from("expense_splits")
        .select("*")
        .eq("expense_id", bill.expense_id)
        .eq("user_id", intent.user_id)
        .maybeSingle();

      if (split) {
        const newSettled = Number(split.settled_minor) + amountMinor;
        await db
          .from("expense_splits")
          .update({
            settled_minor: newSettled,
            status:
              newSettled >= Number(split.share_minor)
                ? "settled"
                : newSettled > 0
                  ? "partial"
                  : "pending",
          })
          .eq("id", split.id);
      }
    }

    await db.from("settlements").insert({
      bill_id: bill.id,
      group_id: bill.group_id,
      from_user: intent.user_id,
      to_user: bill.owner_id,
      amount_minor: amountMinor,
      status: "completed",
      transaction_id: tx.id,
      note: "UPI settlement",
    });

    await db.from("notifications").insert({
      user_id: bill.owner_id,
      type: "payment_received",
      title: "Payment received",
      body: `₹${(amountMinor / 100).toFixed(2)} settled via UPI.`,
      data: { billId: bill.id, transactionId: tx.id },
    });

    await db.from("audit_log").insert({
      actor_id: intent.user_id,
      action: "payment.captured",
      entity: "payment_intents",
      entity_id: intent.id,
      metadata: {
        reference,
        amountMinor,
        transactionId: tx.id,
        provider: intent.provider,
      },
    });

    return NextResponse.json({
      data: { received: true, transactionId: tx.id, status: "captured" },
    });
  } catch (err) {
    // Release the claim so a retried webhook can try again.
    await db
      .from("payment_intents")
      .update({ status: "pending" })
      .eq("id", intent.id);

    return NextResponse.json(
      {
        error: {
          message:
            err instanceof Error ? err.message : "Could not record payment.",
          code: "webhook_processing_failed",
        },
      },
      { status: 500 },
    );
  }
}
