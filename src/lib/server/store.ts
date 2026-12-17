import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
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

export interface Db {
  users: DbUser[];
  sessions: DbSession[];
  groups: DbGroup[];
  splits: DbSplit[];
}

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
  return { users: [], sessions: [], groups: [], splits: [] };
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
