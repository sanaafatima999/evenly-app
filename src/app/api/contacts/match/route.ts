import { jsonError, jsonOk, readJson, unauthorized } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import {
  matchUserForPhone,
  userPhoneHashMap,
} from "~/lib/server/contacts";
import { normalizePhoneDigits, phoneLast4, readDb } from "~/lib/server/store";

/**
 * POST /api/contacts/match — check which of the supplied phone numbers belong
 * to registered Evenly accounts. Only hash comparisons leave this route; the
 * raw numbers are never stored or echoed back.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const raw = Array.isArray(body.contacts) ? body.contacts : [];
  if (raw.length === 0) return jsonOk({ matches: [] });

  const db = await readDb();
  const map = userPhoneHashMap(db);
  const matches: {
    phone_last4: string;
    user_id: string;
    full_name: string;
    upi_vpa: string | null;
  }[] = [];
  const seen = new Set<string>();
  for (const entry of raw.slice(0, 3000)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const phone = typeof obj.phone === "string" ? obj.phone : "";
    if (normalizePhoneDigits(phone).length < 8) continue;
    const matched = matchUserForPhone(phone, user.id, map);
    if (!matched || seen.has(matched.id)) continue;
    seen.add(matched.id);
    matches.push({
      phone_last4: phoneLast4(phone),
      user_id: matched.id,
      full_name: matched.name,
      upi_vpa: matched.upiVpa,
    });
  }
  return jsonOk({ matches });
}
