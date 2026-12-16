import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { ConfigError } from "~/lib/config-error";
import { matchParticipantNames } from "~/lib/contacts-match";
import {
  isVoiceAiConfigured,
  parseExpenseUtterance,
  type ExpenseDraft,
} from "~/lib/ai/expense";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// Best-effort in-process rate limit. Real deployments should also enforce a
// distributed limit at the edge/provider.
const buckets = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 20;
const WINDOW_MS = 60_000;

function rateLimited(userId: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(userId);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > LIMIT;
}

// POST /api/ai/expense/parse
// Body: { transcript: string, correcting?: boolean, draft?: ExpenseDraft }
// Returns a validated draft plus contact-match candidates for each spoken name.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;

  // Frontend-only/local fallback when AI or Supabase admin is not configured.
  if (!isSupabaseAdminConfigured() || !isVoiceAiConfigured()) {
    const body = await readJson<Record<string, unknown>>(request);
    if (!body) return jsonError("Invalid JSON body.");
    const transcript = typeof body.transcript === "string" ? body.transcript : "";
    if (!transcript.trim()) return jsonError("No speech was captured. Try again closer to the microphone.", 400, "empty_transcript");
    const amountMatch = transcript.match(/(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
    const totalMinor = amountMatch ? Math.round(parseFloat(amountMatch[1].replace(/,/g, "")) * 100) : null;
    const lower = transcript.toLowerCase();
    const category = /dinner|lunch|food|breakfast|coffee|pizza|restaurant/.test(lower) ? "food"
      : /cab|uber|ola|taxi|train|bus|flight/.test(lower) ? "transport"
      : /hotel|stay|room/.test(lower) ? "stay"
      : /movie|ticket/.test(lower) ? "entertainment"
      : "other";
    const descMatch = transcript.match(/(?:for|on)\s+([a-zA-Z ]{2,30})/i);
    const description = descMatch ? descMatch[1].trim() : "Expense";
    const nameMatches = [...transcript.matchAll(/\b(?:with|between|and)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g)].map(m => m[1].trim());
    const participants = [{ name: "You", spokenName: "me", isCreator: true, confidence: 1 }, ...nameMatches.filter((n,i)=>nameMatches.indexOf(n)===i).map(n => ({ name: n, spokenName: n, isCreator: false, confidence: 0.7 }))];
    return jsonOk({ draft: { totalMinor, currency: "INR", description, category, merchant: null, paidBy: "creator", splitMethod: "equal", participantCount: participants.length, participants, needsClarification: totalMinor ? [] : ["amount"], confidence: 0.6, warnings: ["Parsed locally (AI not configured). Please review before saving."] }, matches: {}, transcript });
  }

  if (rateLimited(auth.user.id)) {
    return jsonError(
      "Too many voice requests. Please wait a minute.",
      429,
      "rate_limited",
    );
  }

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const transcript = typeof body.transcript === "string" ? body.transcript : "";
  if (!transcript.trim()) {
    return jsonError(
      "No speech was captured. Try again closer to the microphone.",
      400,
      "empty_transcript",
    );
  }

  const correcting = body.correcting === true;
  const draft =
    body.draft && typeof body.draft === "object"
      ? (body.draft as Partial<ExpenseDraft>)
      : null;

  const db = getAdminClient();

  // Known names help the model spell participants the way they exist in the
  // user's own contacts. They are never used to guess an unidentified person.
  const { data: contactRows } = await db
    .from("contacts")
    .select(
      "name, matched:profiles!contacts_matched_user_id_fkey(full_name)",
    )
    .eq("owner_id", auth.user.id)
    .limit(120);

  const knownNames = Array.from(
    new Set(
      (
        (contactRows ?? []) as unknown as {
          name: string | null;
          matched?: { full_name: string | null } | null;
        }[]
      ).flatMap((row) => [row.matched?.full_name, row.name])
        .filter((name): name is string => Boolean(name)),
    ),
  ).slice(0, 80);

  try {
    const parsed = await parseExpenseUtterance({
      transcript,
      draft,
      knownNames,
      correcting,
    });

    const spokenNames = parsed.participants
      .filter((participant) => !participant.isCreator)
      .map((participant) => participant.name);

    const matches = await matchParticipantNames(
      db,
      auth.user.id,
      spokenNames,
    );

    return jsonOk({ draft: parsed, matches, transcript });
  } catch (err) {
    if (err instanceof ConfigError) {
      return jsonError(err.message, err.status, err.code);
    }
    if (
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError")
    ) {
      return jsonError(
        "The AI service took too long. Please try again.",
        504,
        "ai_timeout",
      );
    }
    console.error("[evenly][voice] parse failed", err);
    return jsonError(
      err instanceof Error
        ? err.message
        : "Could not understand that. Please try again.",
      502,
      "ai_failed",
    );
  }
}
