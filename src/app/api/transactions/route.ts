import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
  toMinor,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import { postTransaction } from "~/lib/ledger";

// GET /api/transactions — the user's ledger (sent + received)
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const { data, error } = await db
    .from("transactions")
    .select("*")
    .or(`payer_id.eq.${auth.user.id},payee_id.eq.${auth.user.id}`)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return jsonError(error.message, 500, "db_error");

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const counterpartIds = new Set<string>();
  for (const tx of rows) {
    const isDebit = tx.payer_id === auth.user.id;
    const otherId = isDebit ? tx.payee_id : tx.payer_id;
    if (typeof otherId === "string" && otherId) counterpartIds.add(otherId);
  }

  const { data: profileRows } =
    counterpartIds.size > 0
      ? await db
          .from("profiles")
          .select("id, full_name")
          .in("id", Array.from(counterpartIds))
      : { data: [] as Array<{ id: string; full_name: string | null }> };

  const counterpartNameById = new Map<string, string | null>();
  for (const profile of (profileRows ?? []) as Array<{
    id: string;
    full_name: string | null;
  }>) {
    counterpartNameById.set(profile.id, profile.full_name);
  }

  const enriched = rows.map((tx) => {
    const isDebit = tx.payer_id === auth.user.id;
    const otherId = (isDebit ? tx.payee_id : tx.payer_id) as
      | string
      | null
      | undefined;
    return {
      ...tx,
      direction: isDebit ? "debit" : "credit",
      counterpart: otherId
        ? {
            id: otherId,
            full_name: counterpartNameById.get(otherId) ?? null,
          }
        : null,
    };
  });
  return jsonOk(enriched);
}

// POST /api/transactions — record a transfer
// Ledger-only today. Real UPI/bank transfers will go through a provider and
// stay 'pending' until a signed webhook confirms them.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const toUser = asString(body.toUser ?? body.to_user);
  if (!toUser) return jsonError("Recipient (toUser) is required.");
  if (toUser === auth.user.id) {
    return jsonError("You cannot send money to yourself.");
  }

  const amountMinor = toMinor(body.amount ?? body.amountMinor);
  if (!amountMinor) return jsonError("A positive amount is required.");

  const db = getAdminClient();
  const { data: recipient } = await db
    .from("profiles")
    .select("id")
    .eq("id", toUser)
    .maybeSingle();
  if (!recipient) return jsonError("Recipient not found.", 404, "not_found");

  try {
    const tx = await postTransaction({
      payerId: auth.user.id,
      payeeId: toUser,
      amountMinor,
      method: "ledger",
      description: asString(body.note ?? body.description),
      idempotencyKey: asString(body.idempotencyKey),
      groupId: asString(body.groupId),
    });
    return jsonOk(tx, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Could not record transaction.",
      500,
      "tx_error",
    );
  }
}
