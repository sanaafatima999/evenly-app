import { jsonError, jsonOk, readJson, unauthorized } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import {
  contactRowFor,
  userPhoneHashMap,
} from "~/lib/server/contacts";
import {
  hashPhone,
  newId,
  normalizePhoneDigits,
  phoneLast4,
  readDb,
  trimContacts,
  withDb,
} from "~/lib/server/store";

/**
 * GET /api/contacts — the signed-in user's imported contacts, each matched
 * live against registered accounts by phone hash. Raw phone numbers are never
 * returned or stored.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const db = await readDb();
  const map = userPhoneHashMap(db);
  const rows = db.contacts
    .filter((contact) => contact.ownerId === user.id)
    .map((contact) => contactRowFor(contact, user.id, map));
  return jsonOk(rows);
}

/**
 * POST /api/contacts — import contacts picked from the device or a .vcf file.
 * Stores only an HMAC of each normalised phone number plus its last 4 digits.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const raw = Array.isArray(body.contacts) ? body.contacts : [];
  if (raw.length === 0) return jsonError("No contacts were sent.");

  const incoming = new Map<
    string,
    { name: string; hash: string; last4: string }
  >();
  for (const entry of raw.slice(0, 3000)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const phone = typeof obj.phone === "string" ? obj.phone : "";
    if (normalizePhoneDigits(phone).length < 8) continue;
    const hash = hashPhone(phone);
    if (!hash) continue;
    const name =
      typeof obj.name === "string" ? obj.name.trim().slice(0, 80) : "";
    const existing = incoming.get(hash);
    if (!existing || (!existing.name && name)) {
      incoming.set(hash, {
        name: name || existing?.name || "",
        hash,
        last4: phoneLast4(phone),
      });
    }
  }
  if (incoming.size === 0) {
    return jsonError("That selection had no usable phone numbers.");
  }

  const result = await withDb((db) => {
    const map = userPhoneHashMap(db);
    const now = new Date().toISOString();
    let synced = 0;
    let registered = 0;
    for (const item of incoming.values()) {
      const matched = map.get(item.hash);
      const matchedUserId =
        matched && matched.id !== user.id ? matched.id : null;
      if (matchedUserId) registered += 1;
      const existing = db.contacts.find(
        (contact) =>
          contact.ownerId === user.id && contact.phoneHash === item.hash,
      );
      if (existing) {
        if (item.name) existing.name = item.name;
        existing.phoneLast4 = item.last4;
        existing.matchedUserId = matchedUserId;
      } else {
        db.contacts.push({
          id: newId("cnt"),
          ownerId: user.id,
          name: item.name || "Unknown contact",
          phoneHash: item.hash,
          phoneLast4: item.last4,
          matchedUserId,
          createdAt: now,
        });
      }
      synced += 1;
    }
    trimContacts(db, user.id);
    return { synced, registered };
  });

  return jsonOk(result);
}
