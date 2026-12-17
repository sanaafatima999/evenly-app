import {
  asString,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { createSession } from "~/lib/server/auth";
import {
  hashPassword,
  newId,
  normalizeEmail,
  publicUser,
  syncDurable,
  withDb,
  type DbUser,
} from "~/lib/server/store";

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPhone(phone: string): boolean {
  return /^[0-9+\s-]{8,15}$/.test(phone);
}

/** POST /api/auth/signup — create an account and start a synced session. */
export async function POST(request: Request) {
  if (!syncDurable()) return notConfigured();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const name = asString(body.name ?? body.fullName ?? body.full_name);
  const rawEmail = asString(body.email);
  const phone = asString(body.phone);
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || name.length > 80) return jsonError("Please enter your name.");
  if (!rawEmail || !validEmail(rawEmail)) {
    return jsonError("Please enter a valid email address.");
  }
  if (phone && !validPhone(phone)) {
    return jsonError("Please enter a valid phone number.");
  }
  if (password.length < 6 || password.length > 200) {
    return jsonError("Password must be at least 6 characters long.");
  }

  const email = normalizeEmail(rawEmail);
  const outcome: { conflict: boolean; user: DbUser | null } = {
    conflict: false,
    user: null,
  };

  await withDb((db) => {
    if (db.users.some((entry) => entry.email === email)) {
      outcome.conflict = true;
      return;
    }
    const created: DbUser = {
      id: newId("usr"),
      email,
      name,
      phone: phone ?? null,
      upiVpa: null,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    outcome.user = created;
  });

  if (outcome.conflict || !outcome.user) {
    return jsonError(
      "An account with this email already exists. Try signing in.",
      409,
      "email_taken",
    );
  }

  const user = outcome.user;
  await createSession(user.id);
  return jsonOk({ user: publicUser(user) }, 201);
}
