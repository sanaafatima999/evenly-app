import { cookies } from "next/headers";
import {
  readDb,
  newToken,
  withDb,
  type Db,
  type DbGroup,
  type DbSplit,
  type DbUser,
} from "./store";

export const SESSION_COOKIE = "evenly_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 60; // 60 days

/** Create a persistent session for a user and set the httpOnly cookie. */
export async function createSession(userId: string): Promise<string> {
  const token = newToken();
  await withDb((db) => {
    db.sessions.push({ token, userId, createdAt: new Date().toISOString() });
    // Keep the session table bounded.
    if (db.sessions.length > 5000) {
      db.sessions = db.sessions.slice(-5000);
    }
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return token;
}

/** Return the signed-in user from the session cookie, or null. */
export async function getSessionUser(): Promise<DbUser | null> {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const db = await readDb();
    const session = db.sessions.find((entry) => entry.token === token);
    if (!session) return null;
    return db.users.find((user) => user.id === session.userId) ?? null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await withDb((db) => {
      db.sessions = db.sessions.filter((entry) => entry.token !== token);
    }).catch(() => undefined);
  }
  jar.delete(SESSION_COOKIE);
}

/** Shape a server group for the client. */
export function mapGroup(group: DbGroup, db: Db) {
  const members: string[] = [];
  for (const id of group.memberIds) {
    const user = db.users.find((entry) => entry.id === id);
    if (user) members.push(user.name);
  }
  // Guests are unnamed in the local model; keep only names for display.
  for (const name of group.guestNames) {
    if (!members.includes(name)) members.push(name);
  }
  if (members.length === 0) members.push("You");
  return {
    id: group.id,
    name: group.name,
    type: group.type,
    code: group.code,
    ownerId: group.ownerId,
    memberIds: group.memberIds,
    members,
    createdAt: group.createdAt,
  };
}

export function numericIdFromSplit(split: DbSplit): number {
  if (split.clientId && /^\d{1,16}$/.test(split.clientId)) {
    return Number(split.clientId);
  }
  let hash = 0;
  for (const char of split.id) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash) || 1;
}

/**
 * Map a server split to the client shape, computing ONLY the requesting
 * user's own delta. Other people's debts are never exposed by the API.
 */
export function mapSplitForUser(split: DbSplit, userId: string, db: Db) {
  const yourShare = split.shares.find((share) => share.userId === userId);
  const isPayer = split.paidByUserId === userId;
  const payer = db.users.find((entry) => entry.id === split.paidByUserId);
  let deltaMinor = 0;

  if (isPayer) {
    deltaMinor = split.shares.reduce((sum, share) => {
      if (share.userId === userId) return sum;
      if (share.settled) return sum;
      return sum + share.amountMinor;
    }, 0);
  } else if (yourShare && !yourShare.settled) {
    deltaMinor = -yourShare.amountMinor;
  }

  const others = split.shares.length - 1;
  const baseMeta = isPayer
    ? `You paid · ${split.splitMode === "custom" ? "custom split" : "split"} with ${others} ${others === 1 ? "person" : "people"}`
    : `${payer?.name ?? "Someone else"} paid · your share`;

  return {
    id: numericIdFromSplit(split),
    serverId: split.id,
    title: split.title,
    categoryKey: split.categoryKey,
    amount: Math.round(split.amountMinor / 100),
    meta: baseMeta,
    delta: Math.round(deltaMinor / 100),
    peopleCount: split.shares.length,
    participants: split.shares.map((share) => share.name),
    shares: split.shares.map((share) => ({
      name: share.name,
      amountMinor: share.amountMinor,
    })),
    splitMode: split.splitMode,
    groupId: split.groupId ?? undefined,
    groupName: split.groupName ?? undefined,
    settled: split.shares.every(
      (share) => share.settled || share.userId === split.paidByUserId,
    ),
    isPayer,
    paidByName: isPayer ? "You" : (payer?.name ?? "Someone else"),
    // Shared only with people already involved in this split, so the debtor's
    // UPI app can be opened with the payer's UPI ID pre-filled.
    paidByUpiVpa: payer?.upiVpa ?? null,
    yourShareMinor: yourShare?.amountMinor ?? 0,
    yourShareSettled: yourShare?.settled ?? false,
    createdAt: split.createdAt,
  };
}

export function canSeeSplit(split: DbSplit, userId: string): boolean {
  return (
    split.paidByUserId === userId ||
    split.shares.some((share) => share.userId === userId)
  );
}
