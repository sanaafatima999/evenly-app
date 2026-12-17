export interface MatchCandidate {
  id: string;
  name: string;
  avatarUrl: string | null;
  upiReady: boolean;
  score: number;
  source: "contact" | "directory";
}

export async function matchParticipantNames(
  _db: unknown,
  _ownerId: string,
  names: string[],
): Promise<Record<string, MatchCandidate[]>> {
  const result: Record<string, MatchCandidate[]> = {};
  for (const name of names) result[name] = [];
  return result;
}