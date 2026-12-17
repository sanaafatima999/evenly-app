import {
  hashPhone,
  normalizePhoneDigits,
  type Db,
  type DbContact,
  type DbUser,
} from "./store";

/**
 * Contact matching helpers. Phone numbers are compared only as HMAC hashes,
 * so raw contact numbers are never stored server-side or returned by the API.
 */

export function userPhoneHashMap(db: Db): Map<string, DbUser> {
  const map = new Map<string, DbUser>();
  for (const user of db.users) {
    if (!user.phone) continue;
    const hash = hashPhone(user.phone);
    if (hash) map.set(hash, user);
  }
  return map;
}

export function matchUserForPhone(
  phone: string,
  ownerId: string,
  map: Map<string, DbUser>,
): DbUser | null {
  if (normalizePhoneDigits(phone).length < 8) return null;
  const hash = hashPhone(phone);
  if (!hash) return null;
  const matched = map.get(hash);
  if (!matched || matched.id === ownerId) return null;
  return matched;
}

export function contactRowFor(
  contact: DbContact,
  ownerId: string,
  map: Map<string, DbUser>,
) {
  const matchedUser = map.get(contact.phoneHash) ?? null;
  const matched =
    matchedUser && matchedUser.id !== ownerId ? matchedUser : null;
  return {
    id: contact.id,
    name: contact.name,
    phone_last4: contact.phoneLast4,
    matched_user_id: matched?.id ?? null,
    matched: matched
      ? {
          id: matched.id,
          full_name: matched.name,
          avatar_url: null,
          upi_vpa: matched.upiVpa,
        }
      : null,
  };
}
