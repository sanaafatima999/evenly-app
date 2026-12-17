import {
  forbidden,
  jsonError,
  jsonOk,
  notFound,
  readJson,
  unauthorized,
} from "~/lib/api/helpers";
import { canSeeSplit, getSessionUser, mapGroup, mapSplitForUser } from "~/lib/server/auth";
import { addNotification, readDb, withDb } from "~/lib/server/store";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/groups/[id] — members only; includes only the caller's own split view. */
export async function GET(_request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const db = await readDb();
  const group = db.groups.find((entry) => entry.id === id);
  if (!group) return notFound();
  if (!group.memberIds.includes(user.id)) return forbidden();
  const splits = db.splits
    .filter((split) => split.groupId === group.id && canSeeSplit(split, user.id))
    .map((split) => mapSplitForUser(split, user.id, db));
  return jsonOk({ group: mapGroup(group, db), splits });
}

/**
 * POST /api/groups/[id] — add a registered Evenly user by id, or a guest
 * member by name (members only).
 */
export async function POST(request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const userId =
    typeof body.userId === "string" ? body.userId.trim().slice(0, 80) : "";
  const name =
    typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  if (!userId && !name) return jsonError("Enter a name to add.");

  const result = await withDb((db) => {
    const group = db.groups.find((entry) => entry.id === id);
    if (!group) return { status: "not_found" as const };
    if (!group.memberIds.includes(user.id)) {
      return { status: "forbidden" as const };
    }

    if (userId) {
      const target = db.users.find((entry) => entry.id === userId);
      if (!target) return { status: "user_not_found" as const };
      if (!group.memberIds.includes(target.id)) {
        group.memberIds.push(target.id);
        addNotification(
          db,
          target.id,
          "Added to a group",
          `${user.name} added you to “${group.name}”.`,
        );
      }
      return { status: "ok" as const, group: mapGroup(group, db) };
    }

    const alreadyMember = db.users.some(
      (entry) =>
        entry.name.toLowerCase() === name.toLowerCase() &&
        group.memberIds.includes(entry.id),
    );
    if (
      group.guestNames.length >= 40 ||
      group.guestNames.includes(name) ||
      alreadyMember
    ) {
      return { status: "ok" as const, group: mapGroup(group, db) };
    }
    group.guestNames.push(name);
    return { status: "ok" as const, group: mapGroup(group, db) };
  });

  if (result.status === "not_found") return notFound();
  if (result.status === "user_not_found") {
    return jsonError("That Evenly user could not be found.", 404, "not_found");
  }
  if (result.status === "forbidden") return forbidden();
  return jsonOk(result.group);
}

/** DELETE /api/groups/[id] — only the group's creator can delete it. */
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const result = await withDb((db) => {
    const group = db.groups.find((entry) => entry.id === id);
    if (!group) return "not_found" as const;
    if (group.ownerId !== user.id) return "forbidden" as const;
    db.groups = db.groups.filter((entry) => entry.id !== id);
    return "ok" as const;
  });
  if (result === "not_found") return notFound();
  if (result === "forbidden") return forbidden();
  return jsonOk({ deleted: true });
}
