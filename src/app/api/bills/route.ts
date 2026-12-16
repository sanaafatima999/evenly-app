import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import {
  allocateByItems,
  allocateEqual,
  assertReconciles,
  type BillItemInput,
  type SplitMode,
} from "~/lib/split/allocate";
import { loadBillDetail } from "~/lib/bills";

interface ParticipantInput {
  key: string;
  userId: string | null;
  displayName: string;
  phoneHash: string | null;
  isCreator: boolean;
}

interface ItemInput {
  name: string;
  amountMinor: number;
  assignedTo: string[];
}

function readMinor(
  source: Record<string, unknown>,
  minorKey: string,
  rupeeKey: string,
): number | null {
  const minor = source[minorKey];
  if (typeof minor === "number" && Number.isFinite(minor)) {
    return Math.max(0, Math.round(minor));
  }
  const rupees = source[rupeeKey];
  const numeric =
    typeof rupees === "number"
      ? rupees
      : typeof rupees === "string"
        ? Number(rupees)
        : NaN;
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric * 100);
}

function parseParticipants(
  raw: unknown,
  creator: ParticipantInput,
): ParticipantInput[] {
  const list: ParticipantInput[] = [];
  const seen = new Set<string>();

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const userId = asString(obj.userId ?? obj.user_id);
      const key = asString(obj.key) ?? userId;
      if (!key || seen.has(key)) continue;

      const displayName =
        asString(obj.displayName ?? obj.display_name ?? obj.name) ??
        (userId === creator.userId ? creator.displayName : "Guest");

      list.push({
        key,
        userId,
        displayName,
        phoneHash: asString(obj.phoneHash ?? obj.phone_hash),
        isCreator: userId === creator.userId || obj.isCreator === true,
      });
      seen.add(key);
    }
  }

  // The person who scanned the bill is always a participant.
  if (!list.some((participant) => participant.userId === creator.userId)) {
    list.unshift(creator);
  }

  return list;
}

function parseItems(raw: unknown): ItemInput[] {
  if (!Array.isArray(raw)) return [];
  const items: ItemInput[] = [];
  for (const entry of raw.slice(0, 100)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const name = asString(obj.name);
    const amountMinor = readMinor(obj, "amountMinor", "amount");
    if (!name || amountMinor === null || amountMinor <= 0) continue;
    const assignedTo = Array.isArray(obj.assignedTo)
      ? (obj.assignedTo as unknown[]).filter(
          (value): value is string => typeof value === "string",
        )
      : [];
    items.push({ name: name.slice(0, 120), amountMinor, assignedTo });
  }
  return items;
}

// GET /api/bills — bills the user owns or participates in
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk([]);

  const db = getAdminClient();
  const { data: memberships } = await db
    .from("bill_participants")
    .select("bill_id")
    .eq("user_id", auth.user.id);

  const memberBillIds = (memberships ?? []).map(
    (row: { bill_id: string }) => row.bill_id,
  );

  const ownerQuery = db
    .from("bills")
    .select("*, bill_participants(*), bill_items(*)")
    .eq("owner_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const memberQuery =
    memberBillIds.length > 0
      ? db
          .from("bills")
          .select("*, bill_participants(*), bill_items(*)")
          .in("id", memberBillIds)
          .neq("owner_id", auth.user.id)
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null });

  const [{ data: owned, error: ownedError }, { data: shared, error: sharedError }] =
    await Promise.all([ownerQuery, memberQuery]);

  const error = ownedError ?? sharedError;
  if (error) return jsonError(error.message, 500, "db_error");

  const all = [...(owned ?? []), ...(shared ?? [])].sort((a, b) =>
    String(b.created_at).localeCompare(String(a.created_at)),
  );
  return jsonOk(all);
}

// POST /api/bills — create a bill + shared expense from a reviewed split
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) {
    const body = await readJson<Record<string, unknown>>(request);
    if (!body) return jsonError("Invalid JSON body.");
    const rawParticipants = Array.isArray(body.participants) ? body.participants : [];
    const participants = rawParticipants.map((p, i) => {
      const obj = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
      return {
        key: asString(obj.key) ?? `p${i}`,
        userId: asString(obj.userId ?? obj.user_id),
        displayName: asString(obj.displayName ?? obj.display_name ?? obj.name) ?? `Person ${i + 1}`,
        phoneHash: asString(obj.phoneHash ?? obj.phone_hash),
        isCreator: obj.isCreator === true || i === 0,
      };
    });
    const totalMinor = readMinor(body, "billTotalMinor", "billTotal") ?? 0;
    const id = `local-bill-${Date.now()}`;
    return jsonOk({
      bill: { id, bill_total_minor: totalMinor, created_at: new Date().toISOString(), owner_id: auth.user.id },
      participants,
      shares: participants.map((p) => ({ participantKey: p.key, displayName: p.displayName, owedMinor: participants.length ? Math.round(totalMinor / participants.length) : 0 })),
      localOnly: true,
    });
  }

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const db = getAdminClient();
  const idempotencyKey = asString(body.idempotencyKey);

  if (idempotencyKey) {
    const { data: existing } = await db
      .from("bills")
      .select("id")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existing) {
      const detail = await loadBillDetail(existing.id as string);
      if (detail) return jsonOk(detail, 200);
    }
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id, full_name")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!profile) return jsonError("Profile not found.", 404, "profile_missing");

  const creator: ParticipantInput = {
    key: auth.user.id,
    userId: auth.user.id,
    displayName: profile.full_name ?? "You",
    phoneHash: null,
    isCreator: true,
  };

  const participants = parseParticipants(body.participants, creator);
  if (participants.length === 0) {
    return jsonError("At least one participant is required.");
  }

  const mode: SplitMode =
    body.splitMode === "unequal" || body.splitMode === "item"
      ? body.splitMode
      : "equal";

  const items = parseItems(body.items);
  const chargesRaw =
    body.charges && typeof body.charges === "object"
      ? (body.charges as Record<string, unknown>)
      : {};
  const charges = {
    taxMinor: readMinor(chargesRaw, "taxMinor", "tax") ?? 0,
    serviceMinor: readMinor(chargesRaw, "serviceMinor", "serviceCharge") ?? 0,
    tipMinor: readMinor(chargesRaw, "tipMinor", "tip") ?? 0,
    otherMinor: readMinor(chargesRaw, "otherMinor", "other") ?? 0,
  };

  const itemTotal = items.reduce((sum, item) => sum + item.amountMinor, 0);
  const chargeTotal =
    charges.taxMinor + charges.serviceMinor + charges.tipMinor + charges.otherMinor;

  const requestedTotal = readMinor(body, "totalMinor", "total");
  const totalMinor =
    requestedTotal && requestedTotal > 0 ? requestedTotal : itemTotal + chargeTotal;

  if (!totalMinor || totalMinor <= 0) {
    return jsonError("A positive bill total is required.", 400, "invalid_total");
  }

  const keys = participants.map((participant) => participant.key);
  let shares: Record<string, number>;

  const includeCreator = body.includeCreator !== false;
  const creatorKey = participants.find((p) => p.isCreator)?.key ?? keys[0];
  const splitKeys = includeCreator
    ? keys
    : keys.filter((key) => key !== creatorKey);

  if (splitKeys.length === 0) {
    return jsonError(
      "Add at least one person besides the payer to split with.",
      400,
      "no_participants",
    );
  }

  if (mode === "item") {
    if (items.length === 0) {
      return jsonError("Item split needs at least one item.", 400, "items_required");
    }
    const itemInputs: BillItemInput[] = items.map((item, index) => ({
      id: String(index),
      name: item.name,
      amountMinor: item.amountMinor,
      assignedTo: item.assignedTo,
    }));
    const allocated = allocateByItems(splitKeys, itemInputs, charges, totalMinor);
    shares = {};
    keys.forEach((key) => {
      shares[key] = allocated[key] ?? 0;
    });
  } else if (mode === "unequal") {
    const rawShares =
      body.shares && typeof body.shares === "object"
        ? (body.shares as Record<string, unknown>)
        : {};
    shares = {};
    for (const participant of participants) {
      shares[participant.key] =
        readMinor(rawShares, participant.key, participant.key) ?? 0;
    }
    const enteredTotal = keys.reduce((sum, key) => sum + shares[key], 0);

    // Custom amounts must reconcile exactly; we do not silently invent the
    // difference on the payer's behalf.
    if (enteredTotal !== totalMinor) {
      return jsonError(
        `Amounts add up to ${(enteredTotal / 100).toFixed(2)} but the bill is ${(totalMinor / 100).toFixed(2)}.`,
        400,
        "shares_mismatch",
      );
    }
  } else {
    const parts = allocateEqual(totalMinor, splitKeys.length);
    shares = {};
    keys.forEach((key) => {
      shares[key] = 0;
    });
    splitKeys.forEach((key, index) => {
      shares[key] = parts[index];
    });
  }

  try {
    assertReconciles(shares, totalMinor, keys);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Split does not reconcile.",
      400,
      "unbalanced_split",
    );
  }

  const merchantName = asString(body.merchantName ?? body.merchant);
  const imagePath = asString(body.imagePath);
  const note = asString(body.note);
  const groupId = asString(body.groupId);
  const currency = (asString(body.currency) ?? "INR").toUpperCase().slice(0, 3);
  const category = asString(body.category)?.slice(0, 40) ?? "bill";
  const expenseDateRaw = asString(body.expenseDate);
  const expenseDate =
    expenseDateRaw && /^\d{4}-\d{2}-\d{2}$/.test(expenseDateRaw)
      ? expenseDateRaw
      : null;

  // ── Persist ──────────────────────────────────────────────────────────────
  const { data: bill, error: billError } = await db
    .from("bills")
    .insert({
      owner_id: auth.user.id,
      merchant_name: merchantName,
      image_path: imagePath,
      bill_total_minor: totalMinor,
      currency,
      category,
      expense_date: expenseDate,
      split_mode: mode,
      tax_minor: charges.taxMinor,
      service_minor: charges.serviceMinor,
      tip_minor: charges.tipMinor,
      other_minor: charges.otherMinor,
      group_id: groupId,
      idempotency_key: idempotencyKey,
      status: "open",
    })
    .select("*")
    .single();

  if (billError) return jsonError(billError.message, 500, "db_error");
  const billId = bill.id as string;

  const rollback = async () => {
    await db.from("bills").delete().eq("id", billId);
  };

  // Items
  let itemRows: { id: string; name: string; amount_minor: number; position: number }[] = [];
  if (items.length > 0) {
    const { data: insertedItems, error: itemsError } = await db
      .from("bill_items")
      .insert(
        items.map((item, index) => ({
          bill_id: billId,
          name: item.name,
          amount_minor: item.amountMinor,
          position: index,
        })),
      )
      .select("id, name, amount_minor, position");
    if (itemsError) {
      await rollback();
      return jsonError(itemsError.message, 500, "db_error");
    }
    itemRows = (insertedItems ?? []).sort((a, b) => a.position - b.position);
  }

  // Participants
  const { data: participantRows, error: participantsError } = await db
    .from("bill_participants")
    .insert(
      participants.map((participant) => ({
        bill_id: billId,
        user_id: participant.userId,
        display_name: participant.displayName,
        phone_hash: participant.phoneHash,
        is_creator: participant.isCreator,
        share_minor: shares[participant.key] ?? 0,
        status: participant.userId ? "pending" : "invited",
      })),
    )
    .select("id, user_id, display_name, share_minor, is_creator");

  if (participantsError) {
    await rollback();
    return jsonError(participantsError.message, 500, "db_error");
  }

  const participantIdByKey = new Map<string, string>();
  const participantIdByUserId = new Map<string, string>();
  participants.forEach((participant, index) => {
    const row = participantRows?.[index];
    if (!row) return;
    participantIdByKey.set(participant.key, row.id as string);
    if (participant.userId) {
      participantIdByUserId.set(participant.userId, row.id as string);
    }
  });

  // Item assignments
  const assignmentRows: { bill_item_id: string; bill_participant_id: string }[] = [];
  itemRows.forEach((itemRow, index) => {
    for (const key of items[index]?.assignedTo ?? []) {
      const participantId = participantIdByKey.get(key);
      if (participantId) {
        assignmentRows.push({
          bill_item_id: itemRow.id,
          bill_participant_id: participantId,
        });
      }
    }
  });

  if (assignmentRows.length > 0) {
    const { error: assignmentError } = await db
      .from("bill_item_assignments")
      .insert(assignmentRows);
    if (assignmentError) {
      await rollback();
      return jsonError(assignmentError.message, 500, "db_error");
    }
  }

  // Shared expense (what actually affects balances)
  const description = merchantName ?? note ?? "Shared expense";
  const { data: expense, error: expenseError } = await db
    .from("expenses")
    .insert({
      group_id: groupId,
      description,
      amount_minor: totalMinor,
      currency,
      category,
      expense_date: expenseDate,
      paid_by: auth.user.id,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (expenseError) {
    await rollback();
    return jsonError(expenseError.message, 500, "db_error");
  }

  const splitRows = participants
    .filter(
      (participant) =>
        participant.userId && participant.userId !== auth.user.id,
    )
    .map((participant) => ({
      expense_id: expense.id,
      user_id: participant.userId as string,
      share_minor: shares[participant.key] ?? 0,
      settled_minor: 0,
      status: "pending" as const,
    }))
    .filter((row) => row.share_minor > 0);

  if (splitRows.length > 0) {
    const { error: splitError } = await db
      .from("expense_splits")
      .insert(splitRows);
    if (splitError) {
      await db.from("expenses").delete().eq("id", expense.id);
      await rollback();
      return jsonError(splitError.message, 500, "db_error");
    }
  }

  const { error: linkError } = await db
    .from("bills")
    .update({ expense_id: expense.id })
    .eq("id", billId);
  if (linkError) {
    await db.from("expenses").delete().eq("id", expense.id);
    await rollback();
    return jsonError(linkError.message, 500, "db_error");
  }

  // Notify registered participants (excluding the creator)
  const notificationRows = participants
    .filter(
      (participant) =>
        participant.userId && participant.userId !== auth.user.id,
    )
    .map((participant) => ({
      user_id: participant.userId as string,
      type: "bill_shared",
      title: `${creator.displayName} added you to a split`,
      body: `${description} · ${new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
      }).format((shares[participant.key] ?? 0) / 100)}`,
      data: { billId, expenseId: expense.id },
    }));

  if (notificationRows.length > 0) {
    const { error: notifyError } = await db
      .from("notifications")
      .insert(notificationRows);
    if (notifyError) {
      console.warn(`[evenly][bills] notifications failed: ${notifyError.message}`);
    }
  }

  await db.from("audit_log").insert({
    actor_id: auth.user.id,
    action: "bill.created",
    entity: "bills",
    entity_id: billId,
    metadata: {
      totalMinor,
      mode,
      participants: participants.length,
      expenseId: expense.id,
    },
  });

  const detail = await loadBillDetail(billId);
  if (!detail) return jsonError("Bill created but could not be loaded.", 500);

  return jsonOk(
    {
      ...detail,
      viewer: {
        isOwner: true,
        participant:
          detail.participants.find(
            (participant) => participant.user_id === auth.user.id,
          ) ?? null,
      },
    },
    201,
  );
}
