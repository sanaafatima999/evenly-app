import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
} from "~/lib/api/helpers";
import {
  canViewBill,
  loadBillDetail,
  participantForViewer,
} from "~/lib/bills";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// GET /api/bills/:id — full bill detail (owner or participant only)
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const { id } = await params;
  const detail = await loadBillDetail(id);
  if (!detail) return jsonError("Bill not found.", 404, "not_found");
  if (!canViewBill(detail, auth.user.id)) {
    return jsonError("You do not have access to this bill.", 403, "forbidden");
  }

  return jsonOk({
    ...detail,
    viewer: {
      isOwner: detail.bill.owner_id === auth.user.id,
      participant: participantForViewer(detail, auth.user.id),
    },
  });
}

// DELETE /api/bills/:id — cancel an unsettled bill (owner only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const { id } = await params;
  const detail = await loadBillDetail(id);
  if (!detail) return jsonError("Bill not found.", 404, "not_found");
  if (detail.bill.owner_id !== auth.user.id) {
    return jsonError("Only the bill owner can cancel it.", 403, "forbidden");
  }

  const hasPayments = detail.participants.some(
    (participant) => participant.settled_minor > 0,
  );
  if (hasPayments) {
    return jsonError(
      "This bill already has payments recorded and cannot be cancelled.",
      409,
      "has_payments",
    );
  }

  const db = getAdminClient();

  // Remove the linked expense first so no stale balance remains. Bills cascade
  // their items/participants/assignments.
  if (detail.bill.expense_id) {
    await db.from("expenses").delete().eq("id", detail.bill.expense_id);
  }
  const { error } = await db.from("bills").delete().eq("id", id);
  if (error) return jsonError(error.message, 500, "db_error");

  await db.from("audit_log").insert({
    actor_id: auth.user.id,
    action: "bill.cancelled",
    entity: "bills",
    entity_id: id,
    metadata: { expenseId: detail.bill.expense_id },
  });

  return jsonOk({ id, cancelled: true });
}
