import { ConfigError } from "~/lib/config-error";

/**
 * AI understanding for spoken expenses.
 *
 * The model never writes to the database. It only turns a transcript into a
 * *draft* that the user reviews and edits. The draft is validated here before
 * it is returned, so malformed or hallucinated shapes cannot reach the UI in a
 * trusted form.
 */

export const EXPENSE_CATEGORIES = [
  "food",
  "cabs",
  "shopping",
  "movies",
  "bills",
  "hotels",
  "flights",
  "stays",
  "forex",
  "hospital",
  "visa",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type VoiceSplitMode = "equal" | "unequal" | "item";

export interface DraftParticipant {
  name: string;
  amountMinor: number | null;
  isCreator: boolean;
}

export interface ExpenseDraft {
  totalMinor: number | null;
  description: string | null;
  merchant: string | null;
  category: ExpenseCategory | null;
  date: string | null;
  splitMode: VoiceSplitMode | null;
  participants: DraftParticipant[];
  paidBy: string | null;
  paymentStatus: string | null;
  missing: string[];
  question: string | null;
}

export interface ParseInput {
  transcript: string;
  /** Existing draft for conversational corrections. */
  draft?: Partial<ExpenseDraft> | null;
  /** Names the user already has in contacts, to improve spelling. */
  knownNames?: string[];
  /** true when applying "Change the total to 2,000" style instructions. */
  correcting?: boolean;
}

export function isVoiceAiConfigured(): boolean {
  return Boolean(process.env.AI_EXTRACTION_API_KEY);
}

function aiConfig() {
  const apiKey = process.env.AI_EXTRACTION_API_KEY;
  if (!apiKey) {
    throw new ConfigError(
      "Voice understanding needs an AI provider. Add AI_EXTRACTION_API_KEY on the server (see .env.example), or enter the expense manually.",
      "ai_not_configured",
    );
  }
  return {
    apiKey,
    baseUrl: process.env.AI_BASE_URL ?? "https://api.openai.com/v1",
    model:
      process.env.AI_VOICE_MODEL ??
      process.env.AI_EXTRACTION_MODEL ??
      "gpt-4o-mini",
  };
}

function asText(value: unknown, max = 160): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function asMinor(value: unknown): number | null {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replace(/[^\d.-]/g, ""))
        : NaN;
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric * 100);
}

function asMinorOrZero(value: unknown): number | null {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replace(/[^\d.-]/g, ""))
        : NaN;
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric * 100);
}

function asCategory(value: unknown): ExpenseCategory | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return (EXPENSE_CATEGORIES as readonly string[]).includes(normalized)
    ? (normalized as ExpenseCategory)
    : null;
}

function asSplitMode(value: unknown): VoiceSplitMode | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (normalized === "equal" || normalized === "equally") return "equal";
  if (normalized === "unequal" || normalized === "custom") return "unequal";
  if (normalized === "item" || normalized === "item_based" || normalized === "by_item")
    return "item";
  return null;
}

function asDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^\d{4}-\d{2}-\d{2}$/);
  if (!match) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : value;
}

const MISSING_LABEL: Record<string, string> = {
  total: "What was the total amount?",
  participants: "Who should split this with you?",
  description: "What was this expense for?",
};

/** Coerce arbitrary model output into a safe, well-typed draft. */
export function validateDraft(
  raw: unknown,
  previous?: Partial<ExpenseDraft> | null,
): ExpenseDraft {
  const source =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const totalMinor = asMinor(source.totalMinor ?? source.total);

  let participants: DraftParticipant[] = [];
  if (Array.isArray(source.participants)) {
    const seen = new Set<string>();
    for (const entry of source.participants.slice(0, 20)) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const name = asText(obj.name, 80);
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const isCreator =
        obj.isCreator === true ||
        obj.is_creator === true ||
        /^(me|i|myself|my self|self)$/i.test(name);

      participants.push({
        name: isCreator ? "You" : name,
        amountMinor: asMinorOrZero(obj.amountMinor ?? obj.amount),
        isCreator,
      });
    }
    // Collapse multiple "You" entries into one.
    const creator = participants.find((p) => p.isCreator);
    if (creator) {
      participants = participants.filter((p) => !p.isCreator || p === creator);
    }
  } else if (previous && Array.isArray(previous.participants)) {
    // A correction that does not mention participants must not wipe them.
    participants = previous.participants
      .filter((p) => p && typeof p.name === "string" && p.name.trim())
      .slice(0, 20)
      .map((p) => ({
        name: p.isCreator ? "You" : p.name.trim().slice(0, 80),
        amountMinor: asMinorOrZero(p.amountMinor),
        isCreator: p.isCreator === true,
      }));
  }

  // Models sometimes echo an empty list for a correction that doesn't touch
  // participants. Keep the draft's people instead of silently removing them.
  if (
    participants.length === 0 &&
    previous &&
    Array.isArray(previous.participants) &&
    previous.participants.length > 0
  ) {
    participants = previous.participants
      .filter((p) => p && typeof p.name === "string" && p.name.trim())
      .slice(0, 20)
      .map((p) => ({
        name: p.isCreator ? "You" : p.name.trim().slice(0, 80),
        amountMinor: asMinorOrZero(p.amountMinor),
        isCreator: p.isCreator === true,
      }));
  }

  const splitMode =
    asSplitMode(source.splitMode ?? source.split_mode ?? source.splitType) ??
    previous?.splitMode ??
    null;

  // Individual amounts only make sense for a custom/unequal split.
  if (splitMode !== "unequal" && splitMode !== "item") {
    participants = participants.map((p) => ({ ...p, amountMinor: null }));
  }

  const missing = new Set<string>();
  if (Array.isArray(source.missing)) {
    for (const item of source.missing.slice(0, 10)) {
      const value = typeof item === "string" ? item.trim().toLowerCase() : "";
      if (value) missing.add(value.slice(0, 40));
    }
  }

  const resolvedTotal = totalMinor ?? previous?.totalMinor ?? null;
  if (resolvedTotal === null) missing.add("total");
  if (participants.length === 0) missing.add("participants");
  if (resolvedTotal !== null) missing.delete("total");
  if (participants.length > 0) missing.delete("participants");

  let question = asText(source.question, 240);
  if (!question) {
    const first = Array.from(missing).find((key) => MISSING_LABEL[key]);
    if (first) question = MISSING_LABEL[first];
  }

  return {
    totalMinor: resolvedTotal,
    description: asText(source.description, 160) ?? previous?.description ?? null,
    merchant: asText(source.merchant, 120) ?? previous?.merchant ?? null,
    category: asCategory(source.category) ?? previous?.category ?? null,
    date: asDate(source.date) ?? previous?.date ?? null,
    splitMode,
    participants,
    paidBy: asText(source.paidBy ?? source.paid_by, 80) ?? previous?.paidBy ?? null,
    paymentStatus:
      asText(source.paymentStatus ?? source.payment_status, 120) ??
      previous?.paymentStatus ??
      null,
    missing: Array.from(missing),
    question,
  };
}

const SYSTEM_PROMPT = `You extract structured expense drafts from spoken language for the Evenly expense-splitting app.

Return ONLY a JSON object with exactly these keys:
{
  "totalMinor": integer paise or null,
  "description": string or null,
  "merchant": string or null,
  "category": one of ${EXPENSE_CATEGORIES.join(", ")} or null,
  "date": "YYYY-MM-DD" or null,
  "splitMode": "equal" | "unequal" | "item" | null,
  "participants": [{ "name": string, "amountMinor": integer paise or null, "isCreator": boolean }],
  "paidBy": string or null,
  "paymentStatus": string or null,
  "missing": string[],
  "question": string or null
}

Hard rules:
1. Convert rupees to paise (1800 rupees = 180000). Keep amounts as integers.
2. NEVER invent an amount, participant, date, category or split method that was not stated. If unknown, use null and list it in "missing".
3. "me", "I", "myself" → a participant with isCreator: true and name "You". Always treat the speaker as the payer unless they explicitly say someone else paid.
4. Only fill participants[].amountMinor when the speaker states individual amounts or a custom split.
5. splitMode: "equal" only when equal sharing is stated; "unequal" for custom amounts; "item" only if per-item splitting is described; otherwise null.
6. "missing" may contain only: total, participants, description, date, splitMode, category.
7. "question" is ONE short follow-up question for the most important missing item, otherwise null.
8. Do not use outside knowledge. Do not guess names from similar-sounding words.
9. If the user is correcting an existing draft, apply only the requested changes and keep every other field unchanged.
10. Category must be chosen only from the allowed list.`;

export async function parseExpenseUtterance(input: ParseInput): Promise<ExpenseDraft> {
  const transcript = input.transcript.trim();
  if (!transcript) throw new ConfigError("No speech was captured.", "empty_transcript", 400);
  if (transcript.length > 2_000) {
    throw new ConfigError("That was too long. Try a shorter sentence.", "transcript_too_long", 400);
  }

  const { apiKey, baseUrl, model } = aiConfig();

  const contextLines = [
    `Today's date (IST): ${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}`,
    input.knownNames?.length
      ? `Known contact names (use these exact spellings when they match what was said): ${input.knownNames
          .slice(0, 80)
          .join(", ")}`
      : "",
    input.correcting && input.draft
      ? `Existing draft to update:\n${JSON.stringify(input.draft)}`
      : "",
  ].filter(Boolean);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `${contextLines.join("\n")}\n\nSpoken input:\n"""${transcript}"""`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `AI service returned ${response.status}. ${detail.slice(0, 200)}`.trim(),
    );
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("AI service returned an empty response.");

  let parsed: unknown;
  try {
    const cleaned = content
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("AI returned malformed JSON. Please try again.");
  }

  return validateDraft(parsed, input.correcting ? input.draft : null);
}
