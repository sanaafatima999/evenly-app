import { jsonOk } from "~/lib/api/helpers";
import { clearSession } from "~/lib/server/auth";

/** POST /api/auth/signout — end the current synced session. */
export async function POST() {
  await clearSession();
  return jsonOk({ signedOut: true });
}
