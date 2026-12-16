import type { SupabaseClient } from "@supabase/supabase-js";

export interface MatchCandidate {
  id: string;
  name: string;
  avatarUrl: string | null;
  upiReady: boolean;
  score: number;
  source: "contact" | "directory";
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = temp;
    }
  }
  return previous[b.length];
}

function scoreName(spoken: string, candidate: string): number {
  const a = normalize(spoken);
  const b = normalize(candidate);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.startsWith(b) || b.startsWith(a)) return 0.85;
  if (a.includes(b) || b.includes(a)) return 0.72;

  const aTokens = new Set(a.split(" "));
  const bTokens = new Set(b.split(" "));
  const shared = [...aTokens].filter((token) => bTokens.has(token)).length;
  if (shared > 0) {
    return 0.55 + 0.2 * (shared / Math.max(aTokens.size, bTokens.size));
  }

  const distance = levenshtein(a, b);
  const similarity = 1 - distance / Math.max(a.length, b.length);
  return similarity >= 0.75 ? similarity * 0.6 : 0;
}

/**
 * Score spoken names against the caller's synced contacts and the Evenly
 * directory. Returns every plausible candidate — the UI must always let the
 * user disambiguate. We never auto-pick on the server.
 */
export async function matchParticipantNames(
  db: SupabaseClient,
  ownerId: string,
  names: string[],
): Promise<Record<string, MatchCandidate[]>> {
  const cleaned = Array.from(
    new Set(
      names
        .map((name) => name.trim())
        .filter((name) => name && !/^(you|me|i|myself)$/i.test(name)),
    ),
  ).slice(0, 20);

  const result: Record<string, MatchCandidate[]> = {};
  if (cleaned.length === 0) return result;

  const [{ data: contacts }, ...profileSearches] = await Promise.all([
    db
      .from("contacts")
      .select(
        "name, matched:profiles!contacts_matched_user_id_fkey(id, full_name, avatar_url, upi_vpa)",
      )
      .eq("owner_id", ownerId)
      .limit(500),
    ...cleaned.map((name) =>
      db
        .from("profiles")
        .select("id, full_name, avatar_url, upi_vpa")
        .ilike("full_name", `%${name.replace(/[%_]/g, "")}%`)
        .neq("id", ownerId)
        .limit(8),
    ),
  ]);

  const directory: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    upi_vpa: string | null;
  }[] = [];
  for (const search of profileSearches) {
    const rows = (search as { data?: typeof directory }).data ?? [];
    directory.push(...rows);
  }

  const contactProfiles = (
    (contacts ?? []) as unknown as {
      name: string | null;
      matched?:
        | {
            id: string;
            full_name: string | null;
            avatar_url: string | null;
            upi_vpa: string | null;
          }
        | null;
    }[]
  )
    .map((row) => ({
      name: row.name,
      profile: row.matched ?? null,
    }))
    .filter(
      (row): row is {
        name: string | null;
        profile: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          upi_vpa: string | null;
        };
      } => Boolean(row.profile),
    );

  for (const spoken of cleaned) {
    const byId = new Map<string, MatchCandidate>();

    for (const { name, profile } of contactProfiles) {
      if (profile.id === ownerId) continue;
      const displayName = profile.full_name ?? name ?? "Evenly user";
      const score = Math.max(
        scoreName(spoken, displayName),
        name ? scoreName(spoken, name) : 0,
      );
      if (score < 0.5) continue;
      const existing = byId.get(profile.id);
      if (!existing || existing.score < score) {
        byId.set(profile.id, {
          id: profile.id,
          name: displayName,
          avatarUrl: profile.avatar_url,
          upiReady: Boolean(profile.upi_vpa),
          score,
          source: "contact",
        });
      }
    }

    for (const profile of directory) {
      if (profile.id === ownerId) continue;
      const displayName = profile.full_name ?? "Evenly user";
      const score = scoreName(spoken, displayName);
      if (score < 0.5) continue;
      const existing = byId.get(profile.id);
      if (!existing || existing.score < score) {
        byId.set(profile.id, {
          id: profile.id,
          name: displayName,
          avatarUrl: profile.avatar_url,
          upiReady: Boolean(profile.upi_vpa),
          score,
          source: "directory",
        });
      }
    }

    result[spoken] = [...byId.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  return result;
}
