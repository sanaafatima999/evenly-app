import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * Tiny persistence layer for Evenly's cross-device sync.
 *
 * Storage is a single JSON document. It lives in Upstash Redis / Vercel KV
 * (REST API, no SDK dependency) when `UPSTASH_REDIS_REST_URL` +
 * `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) are
 * set, and in a local JSON file otherwise. No money is ever stored or moved —
 * only accounts, groups and split records.
 */

export interface DbUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  upiVpa: string | null;
  passwordHash: string;
  createdAt: string;
}

export interface DbSession {
  token: string;
  userId: string;
  createdAt: string;
}

export interface DbGroup {
  id: string;
  name: string;
  type: string;
  code: string;
  ownerId: string;
  /** User ids of registered members. */
  memberIds: string[];
  /** Names of people added without an Evenly account. */
  guestNames: string[];
  createdAt: string;
}

export interface DbShare {
  name: string;
  userId: string | null;
  amountMinor: number;
  settled: boolean;
  settledVia: string | null;
  settledAt: string | null;
}

export interface DbSplit {
  id: string;
  clientId?: string;
  title: string;
  categoryKey: string;
  amountMinor: number;
  paidByUserId: string;
  groupId: string | null;
  groupName: string | null;
  splitMode: "equal" | "custom";
  shares: DbShare[];
  createdAt: string;
}

/**
 * A synced contact. Raw phone numbers are never stored: only an HMAC of the
 * normalised number plus the last 4 digits for display.
 */
export interface DbContact {
  id: string;
  ownerId: string;
  name: string;
  phoneHash: string;
  phoneLast4: string;
  matchedUserId: string | null;
  createdAt: string;
}

export interface DbNotification {
  id: string;
  userId: string;
  title: string;
  detail: string | null;
  at: string;
  read: boolean;
}

export interface Db {
  users: DbUser[];
  sessions: DbSession[];
  groups: DbGroup[];
  splits: DbSplit[];
  contacts: DbContact[];
  notifications: DbNotification[];
}

const MAX_NOTIFICATIONS_PER_USER = 50;
const MAX_CONTACTS_PER_USER = 3000;

const KV_URL = (
  process.env.UPSTASH_REDIS_REST_URL ??
  process.env.KV_REST_API_URL ??
  ""
).replace(/\/+$/, "");
const KV_TOKEN =
  process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN ?? "";
const DB_KEY = "evenly:db:v1";

export type StorageKind = "upstash" | "file";

export function storageKind(): StorageKind {
  return KV_URL && KV_TOKEN ? "upstash" : "file";
}

/**
 * Durable sync needs remote KV. In production without KV the file fallback is
 * ephemeral (/tmp), so the app stays in localStorage-only mode instead of
 * pretending data is synced.
 */
export function syncDurable(): boolean {
  return storageKind() === "upstash" || process.env.NODE_ENV !== "production";
}

function emptyDb(): Db {
  return {
    users: [],
    sessions: [],
    groups: [],
    splits: [],
    contacts: [],
    notifications: [],
  };
}

function parseDb(raw: string | null | undefined): Db {
  if (!raw) return emptyDb();
  try {
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      splits: Array.isArray(parsed.splits) ? parsed.splits : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : [],
    };
  } catch {
    return emptyDb();
  }
}

function localFile(): string {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "evenly-db.json");
  }
  return path.join(process.cwd(), ".data", "evenly-db.json");
}

async function kvRead(): Promise<Db> {
  const response = await fetch(`${KV_URL}/get/${encodeURIComponent(DB_KEY)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Sync storage GET failed (${response.status})`);
  }
  const json = (await response.json().catch(() => null)) as {
    result?: string | null;
  } | null;
  return parseDb(json?.result ?? null);
}

async function kvWrite(db: Db): Promise<void> {
  const response = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", DB_KEY, JSON.stringify(db)]),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Sync storage SET failed (${response.status})`);
  }
}

export async function readDb(): Promise<Db> {
  if (storageKind() === "upstash") return kvRead();
  try {
    const raw = await fs.readFile(localFile(), "utf8");
    return parseDb(raw);
  } catch {
    return emptyDb();
  }
}

async function writeDb(db: Db): Promise<void> {
  if (storageKind() === "upstash") {
    await kvWrite(db);
    return;
  }
  const file = localFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(db), "utf8");
}

// Serialize read-modify-write cycles inside one server instance.
let queue: Promise<unknown> = Promise.resolve();

export function withDb<T>(mutator: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await writeDb(db);
    return result;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function newToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "hex");
    const candidate = scryptSync(password, salt, 64);
    return (
      candidate.length === expected.length &&
      timingSafeEqual(candidate, expected)
    );
  } catch {
    return false;
  }
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newGroupCode(): string {
  const bytes = randomBytes(6);
  let code = "";
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return code;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Last 10 digits of a phone number, used for hashing and matching. */
export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function contactHashSecret(): string {
  return (
    process.env.CONTACT_HASH_SECRET ??
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    process.env.KV_REST_API_TOKEN ??
    "evenly-local-contact-hash"
  );
}

/**
 * HMAC-SHA256 of the normalised phone digits. Used both when storing an
 * imported contact and when matching against a registered user's phone, so
 * the raw contact number never leaves the device / never lands in storage.
 */
export function hashPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 8) return "";
  return createHmac("sha256", contactHashSecret())
    .update(digits)
    .digest("hex");
}

export function phoneLast4(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  return digits.slice(-4);
}

/** Add a notification for a user, keeping each user's feed bounded. */
export function addNotification(
  db: Db,
  userId: string,
  title: string,
  detail: string | null = null,
): DbNotification {
  const entry: DbNotification = {
    id: newId("ntf"),
    userId,
    title: title.slice(0, 120),
    detail: detail ? detail.slice(0, 280) : null,
    at: new Date().toISOString(),
    read: false,
  };
  db.notifications.push(entry);
  const mine = db.notifications.filter((item) => item.userId === userId);
  if (mine.length > MAX_NOTIFICATIONS_PER_USER) {
    const keep = new Set(
      mine.slice(-MAX_NOTIFICATIONS_PER_USER).map((item) => item.id),
    );
    db.notifications = db.notifications.filter(
      (item) => item.userId !== userId || keep.has(item.id),
    );
  }
  return entry;
}

export function notificationsForUser(db: Db, userId: string) {
  return db.notifications
    .filter((item) => item.userId === userId)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, MAX_NOTIFICATIONS_PER_USER)
    .map((item) => ({
      id: item.id,
      title: item.title,
      detail: item.detail ?? undefined,
      at: item.at,
      read: item.read,
    }));
}

export function trimContacts(db: Db, ownerId: string) {
  const mine = db.contacts.filter((item) => item.ownerId === ownerId);
  if (mine.length > MAX_CONTACTS_PER_USER) {
    const keep = new Set(mine.slice(-MAX_CONTACTS_PER_USER).map((item) => item.id));
    db.contacts = db.contacts.filter(
      (item) => item.ownerId !== ownerId || keep.has(item.id),
    );
  }
  return mine.length > MAX_CONTACTS_PER_USER
    ? MAX_CONTACTS_PER_USER
    : mine.length;
}

export function formatInrMinor(minor: number): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `₹${(minor / 100).toFixed(2)}`;
  }
}

export function publicUser(user: DbUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    full_name: user.name,
    phone: user.phone,
    upi_vpa: user.upiVpa,
    upiVpa: user.upiVpa,
  };
}
