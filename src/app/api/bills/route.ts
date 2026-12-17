import { asString, getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";

function readMinor(source: Record<string, unknown>, minorKey: string, rupeeKey: string): number | null {
  const minor = source[minorKey];
  if (typeof minor === "number" && Number.isFinite(minor)) return Math.max(0, Math.round(minor));
  const rupees = source[rupeeKey];
  const numeric = typeof rupees === "number" ? rupees : typeof rupees === "string" ? Number(rupees) : NaN;
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric * 100);
}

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