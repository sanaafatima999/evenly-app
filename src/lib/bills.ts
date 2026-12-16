import { getAdminClient } from "~/lib/supabase/admin";

export interface BillItemRow {
  id: string;
  bill_id: string;
  name: string;
  amount_minor: number;
  position: number;
}

export interface BillParticipantRow {
  id: string;
  bill_id: string;
  user_id: string | null;
  display_name: string;
  phone_hash: string | null;
  is_creator: boolean;
  share_minor: number;
  settled_minor: number;
  status: "pending" | "partial" | "paid" | "invited";
}

export interface BillDetail {
  bill: Record<string, unknown> & {
    id: string;
    owner_id: string;
    merchant_name: string | null;
    category: string | null;
    expense_date: string | null;
    bill_total_minor: number;
    image_path: string | null;
    expense_id: string | null;
  };
  items: (BillItemRow & { assignedParticipantIds: string[] })[];
  participants: BillParticipantRow[];
  imageUrl: string | null;
  settlements: Record<string, unknown>[];
  viewer: { isOwner: boolean; participant: BillParticipantRow | null };
}

/**
 * Loads a bill with items, participants, item assignments, settlement history
 * and a short-lived signed URL for the bill image.
 *
 * Returns null when the bill does not exist. Authorization is the caller's job
 * (see `canViewBill`).
 */
export async function loadBillDetail(billId: string): Promise<BillDetail | null> {
  const db = getAdminClient();

  const { data: bill, error } = await db
    .from("bills")
    .select("*")
    .eq("id", billId)
    .maybeSingle();
  if (error) throw error;
  if (!bill) return null;

  const [{ data: items }, { data: participants }, { data: assignments }] =
    await Promise.all([
      db
        .from("bill_items")
        .select("*")
        .eq("bill_id", billId)
        .order("position", { ascending: true }),
      db
        .from("bill_participants")
        .select("*")
        .eq("bill_id", billId)
        .order("created_at", { ascending: true }),
      db
        .from("bill_item_assignments")
        .select("bill_item_id, bill_participant_id, bill_items!inner(bill_id)")
        .eq("bill_items.bill_id", billId),
    ]);

  const assignmentsByItem = new Map<string, string[]>();
  for (const row of assignments ?? []) {
    const key = row.bill_item_id as string;
    const list = assignmentsByItem.get(key) ?? [];
    list.push(row.bill_participant_id as string);
    assignmentsByItem.set(key, list);
  }

  let imageUrl: string | null = null;
  if (bill.image_path) {
    const { data: signed } = await db.storage
      .from("bills")
      .createSignedUrl(bill.image_path, 60 * 60);
    imageUrl = signed?.signedUrl ?? null;
  }

  const { data: settlements } = await db
    .from("settlements")
    .select("*")
    .eq("bill_id", billId)
    .order("created_at", { ascending: false });

  return {
    bill,
    items: (items ?? []).map((item) => ({
      ...item,
      assignedParticipantIds: assignmentsByItem.get(item.id as string) ?? [],
    })),
    participants: (participants ?? []) as BillParticipantRow[],
    imageUrl,
    settlements: settlements ?? [],
    viewer: { isOwner: false, participant: null },
  };
}

export function participantForViewer(
  detail: BillDetail,
  viewerId: string,
): BillParticipantRow | null {
  return (
    detail.participants.find((participant) => participant.user_id === viewerId) ??
    null
  );
}

export function canViewBill(detail: BillDetail, viewerId: string): boolean {
  return (
    detail.bill.owner_id === viewerId ||
    detail.participants.some((participant) => participant.user_id === viewerId)
  );
}
