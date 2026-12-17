import { getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";
import type { ExpenseDraft } from "~/lib/ai/expense";

function localParse(transcript: string): { draft: ExpenseDraft; matches: Record<string, unknown>; transcript: string } {
  const amountMatch = transcript.match(/(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const totalMinor = amountMatch ? Math.round(parseFloat(amountMatch[1].replace(/,/g, "")) * 100) : null;
  const lower = transcript.toLowerCase();
  const category = (/dinner|lunch|food|breakfast|coffee|pizza|restaurant|biryani|snack/.test(lower) ? "food"
    : /cab|uber|ola|taxi|train|bus|flight|auto|metro|ride/.test(lower) ? "cabs"
     : /grocery|vegetable|milk|fruit|market/.test(lower) ? "groceries"
     : /doctor|hospital|medicine|medical|pharmacy/.test(lower) ? "hospital"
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
  return jsonOk(localParse(transcript));
}