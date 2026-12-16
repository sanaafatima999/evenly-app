import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = String(body?.text || "").trim();
    if (!text) return NextResponse.json({ data: null });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      // No server AI key configured; client will use local parser fallback.
      return NextResponse.json({ data: null, reason: "OPENAI_API_KEY not configured" });
    }

    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const prompt = `Extract expense details from this sentence. Return ONLY JSON with keys:
amount (number, minor units not required), currency (string like INR), description (string), category (one of food, groceries, stay, transport, shopping, entertainment, fuel, other), paidBy (string), participants (string[]), splitMethod (one of equal, exact, percentage).
Sentence: ${text}`;

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          { role: "system", content: "You extract structured expense data. Output valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ data: null, reason: "AI request failed" }, { status: 200 });
    }

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content || "";
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return NextResponse.json({ data: null });
    const parsed = JSON.parse(match[0]);
    return NextResponse.json({ data: parsed });
  } catch {
    return NextResponse.json({ data: null }, { status: 200 });
  }
}
