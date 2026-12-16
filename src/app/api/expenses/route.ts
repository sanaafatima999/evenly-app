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

interface ParticipantInput {
  userId: string;
  shareMinor?: number;
}

function equalShares(total: number, count: number): number[] {
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

// GET /api/expenses — expenses the user created, paid, or shares in
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const { data: mySplits } = await db
    .from("expense_splits")
    .select("expense_id")
    .eq("user_id", auth.user.id);

  const splitIds = (mySplits ?? []).map(
    (row: { expense_id: string }) => row.expense_id,
  );
  const orParts = [
    `created_by.eq.${auth.user.id}`,
    `paid_by.eq.${auth.user.id}`,
  ];
  if (splitIds.length > 0) orParts.push(`id.in.(${splitIds.join(",")})`);

  const { data, error } = await db
    .from("expenses")
    .select("*, expense_splits(*)")
    .or(orParts.join(","))
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}

// POST /api/expenses — create an expense and its splits
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const description = asString(body.description);
  if (!description) return jsonError("Description is required.");

  const amountMinor = toMinor(body.amount ?? body.amountMinor);
  if (!amountMinor) return jsonError("A positive amount is required.");

  const paidBy = asString(body.paidBy) ?? auth.user.id;
  const groupId = asString(body.groupId);
  const category = asString(body.category);

  let participants: ParticipantInput[] = [];
  if (Array.isArray(body.participants)) {
    participants = (body.participants as unknown[])
      .map((p) => {
        if (typeof p === "string") return { userId: p };
        if (p && typeof p === "object") {
          const obj = p as Record<string, unknown>;
          const userId = asString(obj.userId ?? obj.user_id);
          if (!userId) return null;
          const share = toMinor(obj.share ?? obj.shareMinor);
          return { userId, shareMinor: share ?? undefined };
        }
        return null;
      })
      .filter((p): p is ParticipantInput => p !== null);
  }
  participants = Array.from(
    new Map(participants.map((p) => [p.userId, p])).values(),
  );
  if (participants.length === 0) participants = [{ userId: auth.user.id }];

  const db = getAdminClient();
  const { data: expense, error } = await db
    .from("expenses")
    .insert({
      description,
      amount_minor: amountMinor,
      paid_by: paidBy,
      created_by: auth.user.id,
      group_id: groupId,
      category,
    })
    .select("*")
    .single();
  if (error) return jsonError(error.message, 500, "db_error");

  const provided = participants.every((p) => p.shareMinor && p.shareMinor > 0);
  const providedSum = participants.reduce(
    (sum, p) => sum + (p.shareMinor ?? 0),
    0,
  );
  const shares =
    provided && providedSum === amountMinor
      ? participants.map((p) => p.shareMinor as number)
      : equalShares(amountMinor, participants.length);

  const splitRows = participants.map((p, i) => ({
    expense_id: expense.id,
    user_id: p.userId,
    share_minor: shares[i],
  }));

  const { data: splits, error: splitError } = await db
    .from("expense_splits")
    .insert(splitRows)
    .select("*");
  if (splitError) {
    await db.from("expenses").delete().eq("id", expense.id);
    return jsonError(splitError.message, 500, "db_error");
  }

  return jsonOk({ ...expense, expense_splits: splits }, 201);
}

// PUT /api/expenses — update metadata (owner only). Amount changes are rejected
// to avoid silently desyncing existing splits; create a new expense instead.
export async function PUT(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const id = asString(body.id);
  if (!id) return jsonError("Expense id is required.");
  if (body.amount !== undefined) {
    return jsonError(
      "Editing amounts is not allowed; create a corrected expense instead.",
      400,
      "immutable_amount",
    );
  }

  const patch: Record<string, unknown> = {};
  const description = asString(body.description);
  if (description) patch.description = description;
  const category = asString(body.category);
  if (category !== null) patch.category = category;
  const status = asString(body.status);
  if (status && ["open", "settled"].includes(status)) patch.status = status;
  if (Object.keys(patch).length === 0) return jsonError("No fields to update.");

  const db = getAdminClient();
  const { data, error } = await db
    .from("expenses")
    .update(patch)
    .eq("id", id)
    .eq("created_by", auth.user.id)
    .select("*, expense_splits(*)")
    .maybeSingle();
  if (error) return jsonError(error.message, 500, "db_error");
  if (!data)
    return jsonError("Expense not found or not yours.", 404, "not_found");
  return jsonOk(data);
}

// DELETE /api/expenses — delete (owner only)
export async function DELETE(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const id = asString(body.id);
  if (!id) return jsonError("Expense id is required.");

  const db = getAdminClient();
  const { error } = await db
    .from("expenses")
    .delete()
    .eq("id", id)
    .eq("created_by", auth.user.id);
  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk({ id });
}
