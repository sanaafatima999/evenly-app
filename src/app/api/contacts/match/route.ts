import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { matchParticipantNames } from "~/lib/contacts-match";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// POST /api/contacts/match
// Body: { names: string[] }
// Returns ranked candidates per spoken name. Never auto-selects.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body || !Array.isArray(body.names)) {
    return jsonError("Body must include a names array.");
  }

  const names = (body.names as unknown[])
    .filter((name): name is string => typeof name === "string")
    .slice(0, 20);

  const db = getAdminClient();
  const matches = await matchParticipantNames(db, auth.user.id, names);
  return jsonOk({ matches });
}
