import { asString, getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";
import { clearSession, getSessionUser } from "~/lib/server/auth";
import { publicUser, withDb } from "~/lib/server/store";

// GET /api/users - the signed-in user's profile (real account when synced,
// local shim otherwise)
export async function GET() {
  const sessionUser = await getSessionUser();
  if (sessionUser) return jsonOk(publicUser(sessionUser));
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk({
    id: auth.user.id,
    email: (auth.user as { email?: string }).email ?? null,
    full_name: (auth.user.user_metadata?.full_name as string | undefined) ?? "You",
    upi_vpa: null,
    phone: null,
  });
}

// DELETE /api/users - delete the signed-in user's account
export async function DELETE() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    const auth = await getAuthUser();
    if (auth.error) return auth.error;
    return jsonOk({ deleted: true, localOnly: true });
  }
  await withDb((db) => {
    db.users = db.users.filter((user) => user.id !== sessionUser.id);
    db.sessions = db.sessions.filter(
      (session) => session.userId !== sessionUser.id,
    );
    db.contacts = db.contacts.filter(
      (contact) => contact.ownerId !== sessionUser.id,
    );
    db.notifications = db.notifications.filter(
      (notification) => notification.userId !== sessionUser.id,
    );
    for (const split of db.splits) {
      for (const share of split.shares) {
        if (share.userId === sessionUser.id) share.userId = null;
      }
    }
    // Remove the deleted account from group membership; keep their name as a
    // guest label so other members still see who was in the group.
    for (const group of db.groups) {
      if (group.memberIds.includes(sessionUser.id)) {
        group.memberIds = group.memberIds.filter(
          (id) => id !== sessionUser.id,
        );
        if (!group.guestNames.includes(sessionUser.name)) {
          group.guestNames.push(sessionUser.name);
        }
      }
    }
  });
  await clearSession();
  return jsonOk({ deleted: true });
}

// POST /api/users - update the signed-in user's profile
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const fullName = asString(body.fullName ?? body.full_name ?? body.name);
  const phone = asString(body.phone);
  const upiVpa = asString(body.upiVpa ?? body.upi_vpa);
  if (upiVpa && !/^[\w.-]{2,256}@[a-zA-Z]{2,64}$/.test(upiVpa)) {
    return jsonError("Enter a valid UPI ID like name@bank.");
  }

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return jsonOk({
      id: auth.user.id,
      full_name: fullName ?? null,
      phone: phone ?? null,
      upi_vpa: upiVpa ?? null,
      localOnly: true,
    });
  }

  const updated = await withDb((db) => {
    const user = db.users.find((entry) => entry.id === sessionUser.id);
    if (!user) return null;
    if (fullName) user.name = fullName.slice(0, 80);
    if (phone !== null) user.phone = phone.slice(0, 20);
    if (upiVpa !== null) user.upiVpa = upiVpa;
    return publicUser(user);
  });
  if (!updated) return jsonError("Account not found.", 404, "not_found");
  return jsonOk(updated);
}
