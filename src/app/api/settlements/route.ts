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

// GET /api/settlements — settlements sent or received by the user
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const { data, error } = await db
    .from("settlements")
    .select("*, transactions(*)")
    .or(`from_user.eq.${auth.user.id},to_user.eq.${auth.user.id}`)
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}

// POST /api/settlements — settle a due via a ledger transaction
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const toUser = asString(body.toUser ?? body.to_user);
  if (!toUser) return jsonError("Recipient (toUser) is required.");
  if (toUser === auth.user.id) {
    return jsonError("You cannot settle with yourself.");
  }

  const amountMinor = toMinor(body.amount ?? body.amountMinor);
  if (!amountMinor) return jsonError("A positive amount is required.");

  const groupId = asString(body.groupId ?? body.group_id);
  const note = asString(body.note);

  try {
    const tx = await postTransaction({
      payerId: auth.user.id,
      payeeId: toUser,
      amountMinor,
      method: "ledger",
      description: note ?? "Settlement",
      idempotencyKey: asString(body.idempotencyKey),
      groupId,
    });

    const db = getAdminClient();
    const { data, error } = await db
      .from("settlements")
      .insert({
        group_id: groupId,
        from_user: auth.user.id,
        to_user: toUser,
        amount_minor: amountMinor,
        status: "completed",
        transaction_id: tx.id,
        note,
      })
      .select("*, transactions(*)")
      .single();
    if (error) return jsonError(error.message, 500, "db_error");
    return jsonOk(data, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Could not record settlement.",
      500,
      "settlement_error",
    );
  }
}

// PUT /api/settlements — update status (participant only)
export async function PUT(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const id = asString(body.id);
  const status = asString(body.status);
  if (!id || !status) return jsonError("Settlement id and status required.");
  if (!["pending", "completed", "failed"].includes(status)) {
    return jsonError("Invalid status.");
  }

  const db = getAdminClient();
  const { data: existing } = await db
    .from("settlements")
    .select("id, from_user, to_user")
    .eq("id", id)
    .maybeSingle();
  if (
    !existing ||
    (existing.from_user !== auth.user.id &&
      existing.to_user !== auth.user.id)
  ) {
    return jsonError("Settlement not found.", 404, "not_found");
  }

  const { data, error } = await db
    .from("settlements")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}
