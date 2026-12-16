/**
 * Money allocation helpers for Scan & Split.
 *
 * Everything is computed in integer minor units (paise) and every helper is
 * guaranteed to return arrays that sum exactly to the requested total. This is
 * the only way to avoid the classic "₹1 missing" rounding bug when splitting a
 * bill, especially with tax / service charge / tip.
 */

export type SplitMode = "equal" | "unequal" | "item";

export interface BillItemInput {
  /** Stable id used by the UI to assign items to people. */
  id: string;
  name: string;
  amountMinor: number;
  /** Participant user ids (or guest keys) this item is assigned to. */
  assignedTo: string[];
}

export interface ChargeInput {
  taxMinor: number;
  serviceMinor: number;
  tipMinor: number;
  /** Any other charge that is part of the bill but not itemised. */
  otherMinor: number;
}

export function sumMinor(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * Split `amountMinor` across `weights` proportionally, distributing leftover
 * paise to the largest fractional remainders (ties broken by index).
 */
export function allocateProportional(
  amountMinor: number,
  weights: number[],
): number[] {
  const count = weights.length;
  if (count === 0) return [];
  if (amountMinor <= 0) return new Array(count).fill(0);

  const totalWeight = sumMinor(weights);
  if (totalWeight <= 0) {
    return allocateEqual(amountMinor, count);
  }

  const exact = weights.map((weight) => (amountMinor * weight) / totalWeight);
  const floors = exact.map((value) => Math.floor(value));
  let remainder = amountMinor - sumMinor(floors);

  const order = exact
    .map((value, index) => ({ index, fraction: value - floors[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  const result = [...floors];
  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    result[order[i].index] += 1;
    remainder -= 1;
  }

  return result;
}

/** Split `amountMinor` into `count` parts that differ by at most 1 paise. */
export function allocateEqual(amountMinor: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amountMinor / count);
  const remainder = amountMinor - base * count;
  return Array.from({ length: count }, (_, index) =>
    base + (index < remainder ? 1 : 0),
  );
}

/**
 * Item-based allocation. Every item is divided equally among the people it is
 * assigned to (unassigned items are shared by everyone). Tax, service charge,
 * tip and other charges are then spread proportionally to each person's item
 * subtotal — which is exactly how restaurants allocate shared charges.
 */
export function allocateByItems(
  participantIds: string[],
  items: BillItemInput[],
  charges: ChargeInput,
  totalMinor: number,
): Record<string, number> {
  const shares: Record<string, number> = {};
  for (const id of participantIds) shares[id] = 0;

  const itemTotal = sumMinor(items.map((item) => item.amountMinor));
  const chargeTotal =
    charges.taxMinor + charges.serviceMinor + charges.tipMinor + charges.otherMinor;

  for (const item of items) {
    const assigned = item.assignedTo.filter((id) => id in shares);
    const targets = assigned.length > 0 ? assigned : participantIds;
    if (targets.length === 0) continue;
    const parts = allocateEqual(item.amountMinor, targets.length);
    targets.forEach((id, index) => {
      shares[id] += parts[index];
    });
  }

  // Allocate the non-item charges proportionally to what each person consumed.
  const weights = participantIds.map((id) => shares[id]);
  const chargeParts = allocateProportional(chargeTotal, weights);
  participantIds.forEach((id, index) => {
    shares[id] += chargeParts[index];
  });

  // The bill total is the source of truth. If OCR/edits left a gap between
  // items + charges and the stated total, spread the difference proportionally
  // so the allocation always reconciles to the bill the user saw.
  const allocated = sumMinor(participantIds.map((id) => shares[id]));
  const gap = totalMinor - allocated;
  if (gap !== 0 && participantIds.length > 0) {
    if (gap > 0) {
      const extra = allocateProportional(
        gap,
        participantIds.map((id) => Math.max(shares[id], 0)),
      );
      participantIds.forEach((id, index) => {
        shares[id] += extra[index];
      });
    } else {
      const reduction = allocateProportional(
        -gap,
        participantIds.map((id) => Math.max(shares[id], 0)),
      );
      participantIds.forEach((id, index) => {
        shares[id] -= reduction[index];
      });
    }
  }

  // Charges may still leave one party negative in pathological bills; never
  // produce a negative share, move the deficit to the largest share instead.
  let cursor = 0;
  while (cursor < participantIds.length) {
    const id = participantIds[cursor];
    if (shares[id] < 0) {
      const deficit = -shares[id];
      shares[id] = 0;
      const richest = participantIds.reduce((best, candidate) =>
        shares[candidate] > shares[best] ? candidate : best,
      );
      shares[richest] -= deficit;
    }
    cursor += 1;
  }

  // Final reconciliation guard (defensive; the maths above should already
  // balance). Keeps the invariant that the sum equals the bill total.
  const finalTotal = sumMinor(participantIds.map((id) => shares[id]));
  if (finalTotal !== totalMinor && participantIds.length > 0) {
    const richest = participantIds.reduce((best, candidate) =>
      shares[candidate] > shares[best] ? candidate : best,
    );
    shares[richest] += totalMinor - finalTotal;
  }

  return shares;
}

/**
 * Fail loudly if a caller-computed allocation does not reconcile. Used by the
 * API before persisting anything, so a broken split can never reach the ledger.
 */
export function assertReconciles(
  shares: Record<string, number>,
  totalMinor: number,
  participantIds: string[],
): void {
  if (participantIds.length === 0) {
    throw new Error("At least one participant is required.");
  }
  const total = sumMinor(participantIds.map((id) => shares[id] ?? 0));
  if (total !== totalMinor) {
    throw new Error(
      `Split does not reconcile: allocated ${total} vs bill total ${totalMinor}.`,
    );
  }
  if (participantIds.some((id) => (shares[id] ?? 0) < 0)) {
    throw new Error("A participant cannot owe a negative amount.");
  }
}

export function formatMinor(minor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(minor / 100);
}
