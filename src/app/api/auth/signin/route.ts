import {
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { createSession } from "~/lib/server/auth";
import {
  normalizeEmail,
  publicUser,
  readDb,
  syncDurable,
  verifyPassword,
} from "~/lib/server/store";

/** POST /api/auth/signin — verify credentials and start a synced session. */
export async function POST(request: Request) {
  if (!syncDurable()) return notConfigured();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const email =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return jsonError("Please enter your email and password.");
  }

  const db = await readDb();
  const user = db.users.find((entry) => entry.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return jsonError("Invalid email or password.", 401, "invalid_credentials");
  }

  await createSession(user.id);
  return jsonOk({ user: publicUser(user) });
}
