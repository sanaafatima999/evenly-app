import { jsonError, jsonOk, readJson, unauthorized } from "~/lib/api/helpers";
import {
  canSeeSplit,
  getSessionUser,
  mapSplitForUser,
} from "~/lib/server/auth";
import {
  addNotification,
  formatInrMinor,
  newId,
  readDb,
  withDb,
  type DbShare,
  type DbSplit,
} from "~/lib/server/store";

const MAX_MINOR = 100_000_000_000; // ₹100 crore cap — generous sanity limit
const MAX_SHARES = 50;

interface ShareInput {
  name: string;
  userId: string | null;
  amountMinor: number;
}

function parseShares(raw: unknown): ShareInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_SHARES) {
    return null;
  }
  const shares: ShareInput[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return null;
    const obj = entry as Record<string, unknown>;
    const name =
      typeof obj.name === "string" ? obj.name.trim().slice(0, 40) : "";
    const amountMinor =
      typeof obj.amountMinor === "number" && Number.isFinite(obj.amountMinor)
        ? Math.round(obj.amountMinor)
        : NaN;
    const userId =
      typeof obj.userId === "string" && obj.userId.trim()
        ? obj.userId.trim().slice(0, 80)
        : null;
    if (!name || !Number.isInteger(amountMinor) || amountMinor < 0) {
      return null;
    }
    shares.push({ name, userId, amountMinor });
  }
  return shares;
}

/** GET /api/splits — only splits where the caller paid or has a share. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const db = await readDb();
  const splits = db.splits
    .filter((split) => canSeeSplit(split, user.id))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((split) => mapSplitForUser(split, user.id, db));
  return jsonOk(splits);
}

/**
 * POST /api/splits — record a split paid by the signed-in user.
 * Accepts the same shape as the client's Split object (amount in rupees) so
 * local-only splits can be uploaded. Idempotent per (payer, clientId).
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const title =
    typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
  if (!title) return jsonError("Add a title for this split.");

  const categoryKey =
    typeof body.categoryKey === "string" && body.categoryKey.trim()
      ? body.categoryKey.trim().slice(0, 30)
      : "bills";
  const splitMode = body.splitMode === "custom" ? "custom" : "equal";
  const clientId =
    typeof body.clientId === "string" && body.clientId.trim()
      ? body.clientId.trim().slice(0, 60)
      : undefined;

  let amountMinor = NaN;
  if (typeof body.amountMinor === "number" && Number.isFinite(body.amountMinor)) {
    amountMinor = Math.round(body.amountMinor);
  } else if (typeof body.amount === "number" && Number.isFinite(body.amount)) {
    amountMinor = Math.round(body.amount * 100);
  } else if (typeof body.amount === "string" && body.amount.trim()) {
    const numeric = Number(body.amount);
    if (Number.isFinite(numeric)) amountMinor = Math.round(numeric * 100);
  }
  if (!Number.isInteger(amountMinor) || amountMinor <= 0 || amountMinor > MAX_MINOR) {
    return jsonError("Enter an amount greater than zero.");
  }

  const parsedShares = parseShares(body.shares);
  if (!parsedShares) {
    return jsonError("Add at least one person to split with.");
  }

  // Any share named "You" (or matching the caller's name) with no linked
  // account is the caller's own share.
  const shares: ShareInput[] = parsedShares.map((share) => ({
    ...share,
    userId:
      share.userId ??
      (share.name.toLowerCase() === "you" ||
      share.name.toLowerCase() === user.name.toLowerCase()
        ? user.id
        : null),
  }));

  const shareSum = shares.reduce((sum, share) => sum + share.amountMinor, 0);
  if (shareSum !== amountMinor) {
    return jsonError(
      "Shares must add up to the total amount.",
      400,
      "shares_mismatch",
    );
  }

  const groupId =
    typeof body.groupId === "string" && body.groupId.trim()
      ? body.groupId.trim().slice(0, 80)
      : null;

  let result: { error?: string; status?: number; split?: DbSplit; view?: ReturnType<typeof mapSplitForUser> } = {};

  await withDb((db) => {
    if (clientId) {
      const existing = db.splits.find(
        (split) => split.clientId === clientId && split.paidByUserId === user.id,
      );
      if (existing) {
        result = {
          split: existing,
          view: mapSplitForUser(existing, user.id, db),
        };
        return;
      }
    }

    let groupName: string | null = null;
    if (groupId) {
      const group = db.groups.find((entry) => entry.id === groupId);
      if (!group) {
        result = { status: 404, error: "That group no longer exists." };
        return;
      }
      if (!group.memberIds.includes(user.id)) {
        result = { status: 403, error: "You are not a member of that group." };
        return;
      }
      groupName = group.name;
      for (const share of shares) {
        if (
          share.userId &&
          share.userId !== user.id &&
          !group.memberIds.includes(share.userId)
        ) {
          result = { status: 403, error: "Everyone you split with must be in the group." };
          return;
        }
      }
      // Match typed names to registered group members (full name or unique
      // first name) so the other person sees this split on their device.
      for (const share of shares) {
        if (share.userId) continue;
        const lower = share.name.toLowerCase();
        const matches = db.users.filter(
          (entry) =>
            group.memberIds.includes(entry.id) &&
            (entry.name.toLowerCase() === lower ||
              entry.name.split(/\s+/)[0].toLowerCase() === lower),
        );
        if (matches.length === 1) share.userId = matches[0].id;
      }
    } else {
      for (const share of shares) {
        if (share.userId && share.userId !== user.id) {
          const exists = db.users.some((entry) => entry.id === share.userId);
          if (!exists) {
            result = { status: 400, error: "One of the people could not be found." };
            return;
          }
        }
      }
      // Match typed names to registered Evenly accounts (full name or unique
      // first name). Unmatched names stay as guest shares for this split.
      for (const share of shares) {
        if (share.userId) continue;
        const lower = share.name.toLowerCase();
        const matches = db.users.filter(
          (entry) =>
            entry.name.toLowerCase() === lower ||
            entry.name.split(/\s+/)[0].toLowerCase() === lower,
        );
        if (matches.length === 1) share.userId = matches[0].id;
      }
    }

    const createdAt = new Date().toISOString();
    const dbShares: DbShare[] = shares.map((share) => ({
      name: share.name,
      userId: share.userId,
      amountMinor: share.amountMinor,
      settled: share.amountMinor === 0,
      settledVia: null,
      settledAt: null,
    }));
    const split: DbSplit = {
      id: newId("spl"),
      clientId,
      title,
      categoryKey,
      amountMinor,
      paidByUserId: user.id,
      groupId: groupId ?? null,
      groupName,
      splitMode,
      shares: dbShares,
      createdAt,
    };
    db.splits.push(split);
    // Let linked participants know on their other devices (alerts page only).
    for (const share of dbShares) {
      if (!share.userId || share.userId === user.id || share.amountMinor <= 0) {
        continue;
      }
      addNotification(
        db,
        share.userId,
        "New split added",
        `${user.name} added “${title}” · your share ${formatInrMinor(share.amountMinor)}`,
      );
    }
    result = { split, view: mapSplitForUser(split, user.id, db) };
  });

  if (result.error) {
    return jsonError(result.error, result.status ?? 400);
  }
  return jsonOk({ split: result.view }, 201);
}
