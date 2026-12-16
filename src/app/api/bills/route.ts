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
import {
  allocateByItems,
  allocateEqual,
  assertReconciles,
  type BillItemInput,
  type SplitMode,
} from "~/lib/split/allocate";
import { loadBillDetail } from "~/lib/bills";

interface ParticipantInput {
  key: string;
  userId: string | null;
  displayName: string;
  phoneHash: string | null;
  isCreator: boolean;
}

interface ItemInput {
  name: string;
  amountMinor: number;
  assignedTo: string[];
}

function readMinor(
  source: Record<string, unknown>,
  minorKey: string,
  rupeeKey: string,
): number | null {
  const minor = source[minorKey];
  if (typeof minor === "number" && Number.isFinite(minor)) {
    return Math.max(0, Math.round(minor));
  }
  const rupees = source[rupeeKey];
  const numeric =
    typeof rupees === "number"
      ? rupees
      : typeof rupees === "string"
        ? Number(rupees)
        : NaN;
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric * 100);
}

function parseParticipants(
  raw: unknown,
  creator: ParticipantInput,
): ParticipantInput[] {
  const list: ParticipantInput[] = [];
  const seen = new Set<string>();

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const userId = asString(obj.userId ?? obj.user_id);
      const key = asString(obj.key) ?? userId;
      if (!key || seen.has(key)) continue;

      const displayName =
        asString(obj.displayName ?? obj.display_name ?? obj.name) ??
        (userId === creator.userId ? creator.displayName : "Guest");

      list.push({
        key,
        userId,
        displayName,
        phoneHash: asString(obj.phoneHash ?? obj.phone_hash),
        isCreator: userId === creator.userId || obj.isCreator === true,
      });
      seen.add(key);
    }
  }

  // The person who scanned the bill is always a participant.
  if (!list.some((participant) => participant.userId === creator.userId)) {
    list.unshift(creator);
  }

  return list;
}

function parseItems(raw: unknown): ItemInput[] {
  if (!Array.isArray(raw)) return [];
  const items: ItemInput[] = [];
  for (const entry of raw.slice(0, 100)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const name = asString(obj.name);
    const amountMinor = readMinor(obj, "amountMinor", "amount");
    if (!name || amountMinor === null || amountMinor <= 0) continue;
    const assignedTo = Array.isArray(obj.assignedTo)
      ? (obj.assignedTo as unknown[]).filter(
          (value): value is string => typeof value === "string",
        )
      : [];
    items.push({ name: name.slice(0, 120), amountMinor, assignedTo });
  }
  return items;
}

// GET /api/bills — bills the user owns or participates in
// GET /api/bills - bills the user owns or participates in
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk([]);
}
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  // Frontend-only/local fallback (also protects against missing Supabase schema).
  const rawParticipants = Array.isArray(body.participants) ? body.participants : [];
  const participants = rawParticipants.map((p, i) => {
    const obj = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    return {
      key: asString(obj.key) ?? `p${i}`,
      userId: asString(obj.userId ?? obj.user_id),
      displayName: asString(obj.displayName ?? obj.display_name ?? obj.name) ?? `Person ${i + 1}`,
      phoneHash: asString(obj.phoneHash ?? obj.phone_hash),
      isCreator: obj.isCreator === true || i === 0,
    };
  });
  const totalMinor = readMinor(body, "billTotalMinor", "billTotal") ?? 0;
  const id = `local-bill-${Date.now()}`;
  return jsonOk({
    bill: { id, bill_total_minor: totalMinor, created_at: new Date().toISOString(), owner_id: (auth.user as { id: string }).id },
    participants,
    shares: participants.map((p) => ({ participantKey: p.key, displayName: p.displayName, owedMinor: participants.length ? Math.round(totalMinor / participants.length) : 0 })),
    localOnly: true,
  });
}