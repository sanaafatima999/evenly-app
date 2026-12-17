import { jsonError, jsonOk, readJson, unauthorized } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import {
  notificationsForUser,
  readDb,
  withDb,
  type DbNotification,
} from "~/lib/server/store";

/**
 * Alerts / notifications for the signed-in account, synced across devices.
 * They are only shown on the Alerts page; there are no push popups.
 */

export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const db = await readDb();
  return jsonOk(notificationsForUser(db, user.id));
}

/** POST /api/notifications — record an activity alert (idempotent by id). */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const title =
    typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!title) return jsonError("Add a title for this notification.");
  const detail =
    typeof body.detail === "string" && body.detail.trim()
      ? body.detail.trim().slice(0, 280)
      : null;
  const requestedId =
    typeof body.id === "string" ? body.id.trim().slice(0, 80) : "";
  const at =
    typeof body.at === "string" && !Number.isNaN(Date.parse(body.at))
      ? new Date(body.at).toISOString()
      : new Date().toISOString();
  const read = body.read === true;

  const created = await withDb((db) => {
    if (requestedId) {
      const existing = db.notifications.find(
        (entry) => entry.userId === user.id && entry.id === requestedId,
      );
      if (existing) return existing;
    }
    const entry: DbNotification = {
      id: requestedId || `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: user.id,
      title,
      detail,
      at,
      read,
    };
    db.notifications.push(entry);
    const mine = db.notifications.filter((item) => item.userId === user.id);
    if (mine.length > 50) {
      const keep = new Set(mine.slice(-50).map((item) => item.id));
      db.notifications = db.notifications.filter(
        (item) => item.userId !== user.id || keep.has(item.id),
      );
    }
    return entry;
  });

  return jsonOk(
    {
      id: created.id,
      title: created.title,
      detail: created.detail ?? undefined,
      at: created.at,
      read: created.read,
    },
    201,
  );
}

/** PATCH /api/notifications — mark read, mark all read, delete one, or clear. */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const action = typeof body.action === "string" ? body.action : "";
  const id = typeof body.id === "string" ? body.id : "";

  const ok = await withDb((db) => {
    if (action === "mark_all_read") {
      for (const entry of db.notifications) {
        if (entry.userId === user.id) entry.read = true;
      }
      return true;
    }
    if (action === "clear") {
      db.notifications = db.notifications.filter(
        (entry) => entry.userId !== user.id,
      );
      return true;
    }
    if (action === "mark_read" && id) {
      for (const entry of db.notifications) {
        if (entry.userId === user.id && entry.id === id) entry.read = true;
      }
      return true;
    }
    if (action === "delete" && id) {
      db.notifications = db.notifications.filter(
        (entry) => !(entry.userId === user.id && entry.id === id),
      );
      return true;
    }
    return false;
  });

  if (!ok) return jsonError("Unsupported action.");
  return jsonOk({ ok: true });
}
