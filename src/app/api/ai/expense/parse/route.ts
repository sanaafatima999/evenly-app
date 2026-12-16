import { getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";
import { ConfigError } from "~/lib/config-error";
import { matchParticipantNames } from "~/lib/contacts-match";
import { isVoiceAiConfigured, parseExpenseUtterance, type ExpenseDraft } from "~/lib/ai/expense";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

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

function localParse(transcript: string): { draft: ExpenseDraft; matches: Record<string, unknown>; transcript: string } {
  const amountMatch = transcript.match(/(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const totalMinor = amountMatch ? Math.round(parseFloat(amountMatch[1].replace(/,/g, "")) * 100) : null;
  const lower = transcript.toLowerCase();
  const category = (/dinner|lunch|food|breakfast|coffee|pizza|restaurant|biryani|snack/.test(lower) ? "food"
    : /cab|uber|ola|taxi|train|bus|flight|auto|metro|ride/.test(lower) ? "cabs"
    : /hotel|stay|room|airbnb/.test(lower) ? "hotels"
    : /movie|ticket|show|concert/.test(lower) ? "movies"
    : /grocery|vegetable|milk|fruit|shopping/.test(lower) ? "shopping"
    : "other") as ExpenseDraft["category"];
  const descMatch = transcript.match(/(?:for|on|at)\s+([a-zA-Z][a-zA-Z ]{1,30})/i);
  const description = (descMatch ? descMatch[1].trim() : null) || (category === "food" ? "Food" : category === "cabs" ? "Ride" : "Expense");
  const nameMatches = [...transcript.matchAll(/\b(?:with|for|between|and)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g)].map(m => m[1].trim());
  const cleanedNames = nameMatches.filter((n) => !/^(Dinner|Lunch|Breakfast|Food|Cab|Taxi|Uber|Ola|Hotel|Stay|Movie|Ticket|Grocery|Groceries|Expense|Ride)$/i.test(n));
  const unique = Array.from(new Set(cleanedNames));
  const participants = [
    { name: "You", amountMinor: null, isCreator: true },
    ...unique.map((n) => ({ name: n, amountMinor: null, isCreator: false })),
  ];
  const draft: ExpenseDraft = {
    totalMinor,
    description,
    merchant: null,
    category,
    date: null,
    splitMode: "equal",
    participants,
    paidBy: "You",
    paymentStatus: null,
    missing: totalMinor ? [] : ["total"],
    question: totalMinor ? null : "How much was the total?",
  };
  return { draft, matches: {}, transcript };
}

export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const transcript = typeof body.transcript === "string" ? body.transcript : "";
  if (!transcript.trim()) {
    return jsonError("No speech was captured. Try again closer to the microphone.", 400, "empty_transcript");
  }

  if (!isSupabaseAdminConfigured() || !isVoiceAiConfigured()) {
    return jsonOk(localParse(transcript));
  }

  if (rateLimited((auth.user as { id: string }).id)) {
    return jsonError("Too many voice requests. Please wait a minute.", 429, "rate_limited");
  }

  const correcting = body.correcting === true;
  const draft = body.draft && typeof body.draft === "object" ? (body.draft as Partial<ExpenseDraft>) : null;

  let knownNames: string[] = [];
  try {
    const db = getAdminClient();
    const { data: contactRows } = await db
      .from("contacts")
      .select("name, matched:profiles!contacts_matched_user_id_fkey(full_name)")
      .eq("owner_id", (auth.user as { id: string }).id)
      .limit(120);

    knownNames = Array.from(
      new Set(
        ((contactRows ?? []) as unknown as { name: string | null; matched?: { full_name: string | null } | null }[])
          .flatMap((row) => [row.matched?.full_name, row.name])
          .filter((name): name is string => Boolean(name)),
      ),
    ).slice(0, 80);
  } catch {
    knownNames = [];
  }

  try {
    const parsed = await parseExpenseUtterance({ transcript, draft, knownNames, correcting });

    const names = (parsed.participants ?? [])
      .filter((p) => !p.isCreator)
      .map((p) => p.name)
      .filter((name): name is string => Boolean(name));

    let matches: Record<string, unknown> = {};
    try {
      matches = await matchParticipantNames(getAdminClient(), (auth.user as { id: string }).id, names) as unknown as Record<string, unknown>;
    } catch {
      matches = {};
    }

    return jsonOk({ draft: parsed, matches, transcript });
  } catch (err) {
    if (err instanceof ConfigError || err instanceof Error) {
      return jsonOk(localParse(transcript));
    }
    return jsonOk(localParse(transcript));
  }
}