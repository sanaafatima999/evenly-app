export interface BillItemRow {
  id: string;
  [key: string]: unknown;
}

export interface BillParticipantRow {
  id: string;
  user_id?: string | null;
  owed_minor?: number;
  paid_minor?: number;
  [key: string]: unknown;
}

export interface BillDetail {
  id: string;
  owner_id: string;
  participants: BillParticipantRow[];
  items: BillItemRow[];
  [key: string]: unknown;
}

export async function loadBillDetail(_billId: string): Promise<BillDetail | null> {
  return null;
}

export function participantForViewer(detail: BillDetail, viewerId: string) {
  return detail.participants.find((p) => p.user_id === viewerId) ?? null;
}

export function canViewBill(detail: BillDetail, viewerId: string): boolean {
  return detail.owner_id === viewerId || detail.participants.some((p) => p.user_id === viewerId);
}