export type PaymentMethod = "ledger" | "upi" | "bank";

export interface PostTransactionInput {
  creatorId: string;
  payerId: string;
  payeeId: string;
  amountMinor: number;
  groupId?: string | null;
  expenseId?: string | null;
  note?: string | null;
  metadata?: Record<string, unknown>;
  paymentMethod?: PaymentMethod;
  idempotencyKey?: string;
}

export interface TransactionRow {
  id: string;
  [key: string]: unknown;
}

export async function postTransaction(_input: PostTransactionInput): Promise<TransactionRow> {
  return { id: `local-tx-${Date.now()}` };
}