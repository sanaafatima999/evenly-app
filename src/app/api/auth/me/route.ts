import { jsonOk } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import { publicUser, syncDurable } from "~/lib/server/store";

/** GET /api/auth/me — the signed-in synced account, or null. */
export async function GET() {
  const user = await getSessionUser();
  return jsonOk({
    user: user ? publicUser(user) : null,
    syncAvailable: syncDurable(),
  });
}
