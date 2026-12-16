import { getAdminClient } from "~/lib/supabase/admin";

export type PaymentMethod = "ledger" | "upi" | "bank";

export interface PostTransactionInput {
  payerId: string;
  payeeId: string;
  amountMinor: number;
  currency?: string;
  method?: PaymentMethod;
  description?: string | null;
  idempotencyKey?: string | null;
  groupId?: string | null;
}

export interface TransactionRow {
  id: string;
  reference: string;
  payer_id: string | null;
  payee_id: string | null;
  amount_minor: number;
  currency: string;
  method: PaymentMethod;
  status: string;
  description: string | null;
  group_id: string | null;
  provider: string | null;
  provider_ref: string | null;
  created_at: string;
}

/**
 * Atomically posts a balanced, idempotent transaction via the Postgres
 * `post_transaction` function. Ledger-only transfers are marked `recorded`.
 *
 * IMPORTANT: real UPI/bank money movement must NOT be marked successful here.
 * Those flows stay `pending` until a signed provider webhook confirms them.
 */
export async function postTransaction(
  input: PostTransactionInput,
): Promise<TransactionRow> {
  const db = getAdminClient();
  const { data, error } = await db.rpc("post_transaction", {
    p_payer: input.payerId,
    p_payee: input.payeeId,
    p_amount_minor: input.amountMinor,
    p_currency: input.currency ?? "INR",
    p_method: input.method ?? "ledger",
    p_description: input.description ?? null,
    p_idempotency_key: input.idempotencyKey ?? null,
    p_group_id: input.groupId ?? null,
  });

  if (error) throw error;
  return data as TransactionRow;
}
