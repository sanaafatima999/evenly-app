import {
  jsonError,
  jsonOk,
  readJson,
  unauthorized,
} from "~/lib/api/helpers";
import { getSessionUser, mapGroup } from "~/lib/server/auth";
import { addNotification, withDb } from "~/lib/server/store";

function extractCode(raw: string): string {
  const match =
    raw.match(/[?&]join=([^&]+)/i) || raw.match(/\/join\/([^/?#]+)/i);
  const value = match?.[1] ? decodeURIComponent(match[1]) : raw;
  return value.trim().toUpperCase().slice(0, 12);
}

/** POST /api/groups/join — join a group using its invite code or link. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const code = typeof body.code === "string" ? extractCode(body.code) : "";
  if (!code) return jsonError("Enter a group code or link.");

  const group = await withDb((db) => {
    const found = db.groups.find((entry) => entry.code === code);
    if (!found) return null;
    if (!found.memberIds.includes(user.id)) {
      found.memberIds.push(user.id);
      if (found.ownerId !== user.id) {
        addNotification(
          db,
          found.ownerId,
          "Someone joined your group",
          `${user.name} joined “${found.name}” using its invite code.`,
        );
      }
    }
    return mapGroup(found, db);
  });

  if (!group) {
    return jsonError("No group found with that code.", 404, "group_not_found");
  }
  return jsonOk(group);
}
