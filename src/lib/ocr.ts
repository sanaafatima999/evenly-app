import { ConfigError } from "~/lib/config-error";

/**
 * Bill OCR + structured extraction.
 *
 * Two independent providers may be configured:
 *   OCR_PROVIDER="ocrspace" + OCR_API_KEY   → image → raw text
 *   AI_EXTRACTION_API_KEY (+ optional AI_BASE_URL / AI_EXTRACTION_MODEL)
 *                                           → raw text → structured JSON
 *
 * If OCR is not configured we throw ConfigError("ocr_not_configured"). The UI
 * then offers manual entry — we never invent bill items or amounts.
 */

export interface ExtractedItem {
  name: string;
  amountMinor: number;
}

export interface ExtractedBill {
  merchant: string | null;
  items: ExtractedItem[];
  taxMinor: number;
  serviceMinor: number;
  tipMinor: number;
  otherMinor: number;
  totalMinor: number | null;
  currency: string;
  /** "ai" when an LLM structured the OCR text, "heuristic" for the parser. */
  source: "ai" | "heuristic";
  rawText?: string;
}

interface AiItem {
  name?: unknown;
  price?: unknown;
  amount?: unknown;
}

interface AiPayload {
  merchant?: unknown;
  items?: unknown;
  tax?: unknown;
  serviceCharge?: unknown;
  service_charge?: unknown;
  tip?: unknown;
  total?: unknown;
  currency?: unknown;
}

function toMinorValue(value: unknown): number {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replace(/[^\d.-]/g, ""))
        : NaN;
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

function cleanAmount(raw: string): number {
  const value = Number(raw.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

const CHARGE_PATTERNS: { key: keyof Pick<ExtractedBill, "taxMinor" | "serviceMinor" | "tipMinor" | "otherMinor">; re: RegExp }[] = [
  { key: "taxMinor", re: /\b(gst|vat|tax|cgst|sgst|igst)\b/i },
  { key: "serviceMinor", re: /\b(service\s*(charge|charges)|svc)\b/i },
  { key: "tipMinor", re: /\b(tip|gratuity)\b/i },
  { key: "otherMinor", re: /\b(round\s*off|packing|delivery|convenience)\b/i },
];

/**
 * Deterministic parser for typical Indian restaurant/shop bills:
 *   "Paneer Tikka        320.00"
 *   "GST 5%               42.50"
 *   "Grand Total          892.50"
 */
export function parseBillText(rawText: string): ExtractedBill {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: ExtractedItem[] = [];
  let taxMinor = 0;
  let serviceMinor = 0;
  let tipMinor = 0;
  let otherMinor = 0;
  let totalMinor: number | null = null;

  const amountAtEnd = /^(.*?)(?:\.{2,}|\s{2,}|\s)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)\s*$/i;
  const totalLine = /\b(grand\s*total|net\s*(amount|payable)|total\s*(amount|payable)|amount\s*due|bill\s*total|total)\b/i;

  for (const line of lines) {
    if (/\b(sub\s*total|subtotal)\b/i.test(line)) continue;

    const match = line.match(amountAtEnd);
    if (!match) continue;

    const label = match[1].replace(/[.\s]+$/, "").trim();
    const amount = cleanAmount(match[2]);
    if (!label || amount <= 0) continue;

    if (totalLine.test(label) && !/\b(sub|tax|gst|service|tip)\b/i.test(label)) {
      // The last "total" line wins.
      totalMinor = amount;
      continue;
    }

    const charge = CHARGE_PATTERNS.find(({ re }) => re.test(label));
    if (charge) {
      if (charge.key === "taxMinor") taxMinor += amount;
      else if (charge.key === "serviceMinor") serviceMinor += amount;
      else if (charge.key === "tipMinor") tipMinor += amount;
      else otherMinor += amount;
      continue;
    }

    // Skip obvious non-item rows.
    if (/\b(cash|change|card|upi|paid|balance|invoice|bill\s*no|date|time|table|gstin|phone|mobile)\b/i.test(label)) {
      continue;
    }

    items.push({ name: label.slice(0, 120), amountMinor: amount });
  }

  const merchant =
    lines.find(
      (line) =>
        /[a-z]/i.test(line) &&
        !/\d{3,}/.test(line) &&
        !/\b(invoice|bill|tax|gst|date|time|table|phone|mobile|receipt)\b/i.test(
          line,
        ),
    ) ?? null;

  const itemTotal = items.reduce((sum, item) => sum + item.amountMinor, 0);
  const computedTotal = itemTotal + taxMinor + serviceMinor + tipMinor + otherMinor;

  return {
    merchant: merchant ? merchant.slice(0, 120) : null,
    items,
    taxMinor,
    serviceMinor,
    tipMinor,
    otherMinor,
    totalMinor: totalMinor ?? (computedTotal > 0 ? computedTotal : null),
    currency: "INR",
    source: "heuristic",
    rawText,
  };
}

function aiConfigured(): boolean {
  return Boolean(process.env.AI_EXTRACTION_API_KEY);
}

async function structureWithAi(rawText: string): Promise<ExtractedBill | null> {
  const apiKey = process.env.AI_EXTRACTION_API_KEY;
  if (!apiKey) return null;

  const baseUrl = process.env.AI_BASE_URL ?? "https://api.openai.com/v1";
  const model = process.env.AI_EXTRACTION_MODEL ?? "gpt-4o-mini";

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You extract structured data from OCR text of bills. Return ONLY JSON with keys: merchant (string|null), items (array of {name, price}), tax (number), serviceCharge (number), tip (number), total (number), currency (string). Prices are decimal rupees. Never invent items that are not present. Use 0 for missing charges.",
        },
        { role: "user", content: rawText.slice(0, 12_000) },
      ],
    }),
  });

  if (!response.ok) {
    console.warn(`[evenly][ocr] AI extraction failed: ${response.status}`);
    return null;
  }

  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) return null;

  let payload: AiPayload;
  try {
    payload = JSON.parse(content) as AiPayload;
  } catch {
    return null;
  }

  const items = Array.isArray(payload.items)
    ? (payload.items as AiItem[])
        .map((item) => ({
          name: typeof item.name === "string" ? item.name.trim().slice(0, 120) : "",
          amountMinor: toMinorValue(item.price ?? item.amount),
        }))
        .filter((item) => item.name && item.amountMinor > 0)
    : [];

  const totalMinor = toMinorValue(payload.total) || null;

  return {
    merchant:
      typeof payload.merchant === "string" && payload.merchant.trim()
        ? payload.merchant.trim().slice(0, 120)
        : null,
    items,
    taxMinor: toMinorValue(payload.tax),
    serviceMinor: toMinorValue(payload.serviceCharge ?? payload.service_charge),
    tipMinor: toMinorValue(payload.tip),
    otherMinor: 0,
    totalMinor,
    currency:
      typeof payload.currency === "string" && payload.currency
        ? payload.currency.toUpperCase()
        : "INR",
    source: "ai",
    rawText,
  };
}

/**
 * Run OCR on an uploaded image. Throws ConfigError when no OCR provider is
 * configured so the caller can offer manual entry instead.
 */
export async function runOcr(image: Blob, filename: string): Promise<string> {
  const provider = process.env.OCR_PROVIDER;
  const apiKey = process.env.OCR_API_KEY;

  if (!provider || !apiKey) {
    throw new ConfigError(
      "Bill scanning needs an OCR provider. Add OCR_PROVIDER and OCR_API_KEY (see .env.example), or enter the bill manually.",
      "ocr_not_configured",
    );
  }

  if (provider !== "ocrspace") {
    throw new ConfigError(
      `OCR provider "${provider}" is not supported yet. Configure OCR_PROVIDER=ocrspace or add an adapter in src/lib/ocr.ts.`,
      "ocr_provider_unsupported",
    );
  }

  const form = new FormData();
  form.append("file", image, filename);
  form.append("language", "eng");
  form.append("isOverlayRequired", "false");
  form.append("OCREngine", "2");
  form.append("isTable", "true");

  const response = await fetch("https://api.ocr.space/parse/image", {
    method: "POST",
    headers: { apikey: apiKey },
    body: form,
  });

  if (!response.ok) {
    throw new Error(`OCR provider returned ${response.status}.`);
  }

  const json = (await response.json()) as {
    IsErroredOnProcessing?: boolean;
    ErrorMessage?: string[] | string;
    ParsedResults?: { ParsedText?: string }[];
  };

  if (json.IsErroredOnProcessing) {
    const message = Array.isArray(json.ErrorMessage)
      ? json.ErrorMessage.join(" ")
      : json.ErrorMessage;
    throw new Error(message || "OCR provider could not read this image.");
  }

  const text = (json.ParsedResults ?? [])
    .map((result) => result.ParsedText ?? "")
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("No readable text found in that image. Try a clearer photo.");
  }

  return text;
}

/** Full pipeline: image → OCR text → (AI or heuristic) structured bill. */
export async function extractBillFromImage(
  image: Blob,
  filename: string,
): Promise<ExtractedBill> {
  const rawText = await runOcr(image, filename);
  if (aiConfigured()) {
    const structured = await structureWithAi(rawText);
    if (structured) return structured;
  }
  return parseBillText(rawText);
}
