import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
} from "~/lib/api/helpers";
import { loadBillDetail } from "~/lib/bills";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// POST /api/bills/:id/remind — nudge everyone who still owes (owner only)
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk({ reminded: 0, localOnly: true });

  const { id } = await params;
  const detail = await loadBillDetail(id);
  if (!detail) return jsonError("Bill not found.", 404, "not_found");
  if (detail.bill.owner_id !== auth.user.id) {
    return jsonError("Only the bill owner can send reminders.", 403, "forbidden");
  }

  const pending = detail.participants.filter(
    (participant) =>
      participant.user_id &&
      participant.user_id !== auth.user.id &&
      participant.settled_minor < participant.share_minor,
  );

  if (pending.length === 0) {
    return jsonOk({ reminded: 0 });
  }

  const db = getAdminClient();
  const merchant = detail.bill.merchant_name ?? "the bill";
  const rows = pending.map((participant) => ({
    user_id: participant.user_id as string,
    type: "bill_reminder",
    title: "Payment reminder",
    body: `You still owe ₹${(
      (participant.share_minor - participant.settled_minor) /
      100
    ).toFixed(2)} for ${merchant}.`,
    data: { billId: id, expenseId: detail.bill.expense_id },
  }));

  const { error } = await db.from("notifications").insert(rows);
  if (error) return jsonError(error.message, 500, "db_error");

  await db.from("audit_log").insert({
    actor_id: auth.user.id,
    action: "bill.reminded",
    entity: "bills",
    entity_id: id,
    metadata: { reminded: rows.length },
  });

  return jsonOk({ reminded: rows.length });
}
