import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import { hashPhone, last4, normalizePhone } from "~/lib/contacts";

// GET /api/contacts — the user's synced contacts
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk([]);

  const db = getAdminClient();
  const { data, error } = await db
    .from("contacts")
    .select(
      "*, matched:profiles!contacts_matched_user_id_fkey(id, full_name, avatar_url, upi_vpa)",
    )
    .eq("owner_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}

// POST /api/contacts — sync device contacts (privacy-preserving)
// The client sends { contacts: [{ name, phone }] }. We normalize + HMAC every
// number, store only hashes, and match against registered users. Raw contact
// phone numbers are never persisted.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return jsonOk({ synced: 0, localOnly: true });

  if (!process.env.CONTACT_HASH_SECRET) {
    return jsonError(
      "CONTACT_HASH_SECRET is not configured.",
      503,
      "not_configured",
    );
  }

  const body = await readJson<Record<string, unknown>>(request);
  if (!body || !Array.isArray(body.contacts)) {
    return jsonError("Body must include a contacts array.");
  }

  const incoming = (body.contacts as unknown[])
    .slice(0, 2000)
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const phone = normalizePhone(obj.phone ?? obj.number);
      if (!phone) return null;
      return {
        name: asString(obj.name) ?? null,
        phone,
        phone_hash: hashPhone(phone),
        phone_last4: last4(phone),
      };
    })
    .filter(
      (c): c is {
        name: string | null;
        phone: string;
        phone_hash: string;
        phone_last4: string;
      } => c !== null,
    );

  if (incoming.length === 0) return jsonOk({ synced: 0, matched: [] });

  // De-duplicate by hash
  const byHash = new Map<string, (typeof incoming)[number]>();
  for (const c of incoming) byHash.set(c.phone_hash, c);
  const hashes = Array.from(byHash.keys());

  // Match against registered profiles
  const db = getAdminClient();
  const { data: matchedProfiles, error: matchError } = await db
    .from("profiles")
    .select("id, full_name, avatar_url, phone_hash")
    .in("phone_hash", hashes);
  if (matchError) return jsonError(matchError.message, 500, "db_error");

  const matchByHash = new Map<
    string,
    { id: string; full_name: string | null; avatar_url: string | null }
  >();
  for (const p of matchedProfiles ?? []) {
    if (p.phone_hash) matchByHash.set(p.phone_hash, p);
  }

  const rows = Array.from(byHash.values()).map((c) => ({
    owner_id: auth.user.id,
    name: c.name,
    phone_hash: c.phone_hash,
    phone_last4: c.phone_last4,
    matched_user_id: matchByHash.get(c.phone_hash)?.id ?? null,
    invited: !matchByHash.has(c.phone_hash),
  }));

  const { error: upsertError } = await db
    .from("contacts")
    .upsert(rows, { onConflict: "owner_id,phone_hash" });
  if (upsertError) return jsonError(upsertError.message, 500, "db_error");

  const matched = Array.from(matchByHash.values()).map((p) => ({
    userId: p.id,
    fullName: p.full_name,
    avatarUrl: p.avatar_url,
  }));

  return jsonOk({
    synced: rows.length,
    registered: matched.length,
    matched,
  });
}
