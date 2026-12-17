import { jsonError, jsonOk, readJson, unauthorized } from "~/lib/api/helpers";
import { getSessionUser, mapGroup } from "~/lib/server/auth";
import {
  newGroupCode,
  newId,
  readDb,
  withDb,
  type DbGroup,
} from "~/lib/server/store";

/** GET /api/groups — groups the signed-in user belongs to. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const db = await readDb();
  const groups = db.groups
    .filter((group) => group.memberIds.includes(user.id))
    .map((group) => mapGroup(group, db));
  return jsonOk(groups);
}

/** POST /api/groups — create a group with an invite code. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  const type =
    typeof body.type === "string" && body.type.trim()
      ? body.type.trim().slice(0, 30)
      : "Friends";
  if (!name) return jsonError("Please enter a group name.");

  const created = await withDb((db) => {
    let code = newGroupCode();
    while (db.groups.some((group) => group.code === code)) {
      code = newGroupCode();
    }
    const group: DbGroup = {
      id: newId("grp"),
      name,
      type,
      code,
      ownerId: user.id,
      memberIds: [user.id],
      guestNames: [],
      createdAt: new Date().toISOString(),
    };
    db.groups.push(group);
    return mapGroup(group, db);
  });

  return jsonOk(created, 201);
}
