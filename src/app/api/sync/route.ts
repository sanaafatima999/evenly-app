import { jsonOk, unauthorized } from "~/lib/api/helpers";
import {
  canSeeSplit,
  getSessionUser,
  mapGroup,
  mapSplitForUser,
} from "~/lib/server/auth";
import {
  notificationsForUser,
  publicUser,
  readDb,
} from "~/lib/server/store";

/**
 * GET /api/sync — everything the signed-in user can see:
 * their profile, the groups they belong to, and ONLY the splits they are part
 * of (with their own delta). No public group balances are returned.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const db = await readDb();

  const groups = db.groups
    .filter((group) => group.memberIds.includes(user.id))
    .map((group) => mapGroup(group, db));

  const splits = db.splits
    .filter((split) => canSeeSplit(split, user.id))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((split) => mapSplitForUser(split, user.id, db));
  const notifications = notificationsForUser(db, user.id);

  return jsonOk({
    user: publicUser(user),
    groups,
    splits,
    notifications,
  });
}
