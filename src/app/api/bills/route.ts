import { asString, getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import {
  addNotification,
  formatInrMinor,
  newId,
  readDb,
  withDb,
  type DbShare,
  type DbSplit,
} from "~/lib/server/store";

/** Equal split in paise with leftover paise going to the first people. */
function allocateEqual(totalMinor: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;
  return Array.from({ length: count }, (_, index) =>
    base + (index < remainder ? 1 : 0),
  );
}

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    const auth = await getAuthUser();
    if (auth.error) return auth.error;
    return jsonOk([]);
  }
  const db = await readDb();
  const bills = db.splits
    .filter(
      (split) =>
        split.paidByUserId === sessionUser.id ||
        split.shares.some((share) => share.userId === sessionUser.id),
    )
    .map((split) => ({
      id: split.id,
      merchant_name: split.title,
      bill_total_minor: split.amountMinor,
      created_at: split.createdAt,
    }));
  return jsonOk(bills);
}

export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const rawTotal = body.totalMinor;
  const totalMinor =
    typeof rawTotal === "number" && Number.isFinite(rawTotal)
      ? Math.round(rawTotal)
      : NaN;
  if (!Number.isInteger(totalMinor) || totalMinor <= 0 || totalMinor > 100_000_000_000) {
    return jsonError("Enter an amount greater than zero.");
  }

  const rawParticipants = Array.isArray(body.participants) ? body.participants : [];
  const rawShares =
    body.shares && typeof body.shares === "object"
      ? (body.shares as Record<string, unknown>)
      : {};
  if (rawParticipants.length === 0 || rawParticipants.length > 50) {
    return jsonError("Add at least one person to split with.");
  }

  const merchantName = asString(body.merchantName);
  const note = asString(body.note);
  const title = (merchantName ?? note ?? "Voice expense").slice(0, 80);
  const category =
    asString(body.category)?.slice(0, 30) ?? "other";
  const splitMode = body.splitMode === "unequal" ? "custom" : "equal";
  const includeCreator = body.includeCreator !== false;
  const idempotencyKey =
    asString(body.idempotencyKey)?.slice(0, 80) ?? undefined;
  const sessionUser = await getSessionUser();

  const base = rawParticipants.map((entry, index) => {
    const obj = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    return {
      key: asString(obj.key) ?? `p${index}`,
      userId: asString(obj.userId ?? obj.user_id),
      displayName:
        asString(obj.displayName ?? obj.display_name ?? obj.name) ??
        `Person ${index + 1}`,
      isCreator: obj.isCreator === true || index === 0,
    };
  });

  // Pull the explicit share for each participant; fall back to an equal split
  // if the client didn't send shares.
  const explicit = base.map((person) => {
    const raw = rawShares[person.key] ?? rawShares[person.userId ?? ""];
    if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
      return Math.round(raw);
    }
    return null;
  });
  const allExplicit =
    explicit.every((value) => value !== null) &&
    explicit.reduce((sum, value) => sum + (value ?? 0), 0) === totalMinor;

  let shareMinor: number[];
  if (allExplicit) {
    shareMinor = explicit.map((value) => value ?? 0);
  } else {
    const eligibleIndexes = base
      .map((person, index) => ({ person, index }))
      .filter(({ person }) => includeCreator || !person.isCreator)
      .map(({ index }) => index);
    const parts = allocateEqual(totalMinor, eligibleIndexes.length);
    shareMinor = base.map(() => 0);
    eligibleIndexes.forEach((participantIndex, index) => {
      shareMinor[participantIndex] = parts[index];
    });
  }

  let billId = `local-bill-${Date.now()}`;
  let synced = false;
  const now = new Date().toISOString();

  if (sessionUser) {
    const sessionId = sessionUser.id;
    const db = await readDb();
    const existing = idempotencyKey
      ? db.splits.find(
          (split) =>
            split.clientId === idempotencyKey &&
            split.paidByUserId === sessionId,
        )
      : undefined;

    const persisted = await withDb((store) => {
      if (existing) return existing;
      const validUserIds = new Set(store.users.map((user) => user.id));
      const shares: DbShare[] = base.map((person, index) => {
        let userId: string | null = null;
        if (person.isCreator || person.userId === sessionId) {
          userId = sessionId;
        } else if (person.userId && validUserIds.has(person.userId)) {
          userId = person.userId;
        }
        return {
          name: person.isCreator ? "You" : person.displayName,
          userId,
          amountMinor: shareMinor[index] ?? 0,
          settled: (shareMinor[index] ?? 0) === 0,
          settledVia: null,
          settledAt: null,
        };
      });
      const split: DbSplit = {
        id: newId("spl"),
        clientId: idempotencyKey,
        title,
        categoryKey: category,
        amountMinor: totalMinor,
        paidByUserId: sessionId,
        groupId: null,
        groupName: null,
        splitMode,
        shares,
        createdAt: now,
      };
      store.splits.push(split);
      const payerName =
        store.users.find((entry) => entry.id === sessionId)?.name ?? "Someone";
      for (const share of shares) {
        if (
          !share.userId ||
          share.userId === sessionId ||
          share.amountMinor <= 0
        ) {
          continue;
        }
        addNotification(
          store,
          share.userId,
          "New split added",
          `${payerName} added “${title}” · your share ${formatInrMinor(share.amountMinor)}`,
        );
      }
      return split;
    });

    if (persisted) {
      billId = persisted.id;
      synced = true;
    }
  }

  return jsonOk({
    bill: {
      id: billId,
      merchant_name: merchantName,
      note,
      bill_total_minor: totalMinor,
      created_at: now,
      owner_id: sessionUser?.id ?? auth.user.id,
      synced,
    },
    participants: base.map((person, index) => ({
      id: `${billId}-${index}`,
      user_id:
        sessionUser && (person.isCreator || person.userId === sessionUser.id)
          ? sessionUser.id
          : person.userId,
      display_name: person.isCreator ? "You" : person.displayName,
      share_minor: shareMinor[index] ?? 0,
    })),
  });
}
