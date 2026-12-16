import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: { message: "OPENAI_API_KEY not configured. Browser speech recognition will be used." } }, { status: 501 });
    }

    const form = await request.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: { message: "Audio file is required." } }, { status: 400 });
    }

    const forward = new FormData();
    forward.append("file", file, "speech.webm");
    forward.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "whisper-1");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: forward,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: { message: json?.error?.message || "Transcription failed." } }, { status: 502 });
    }

    return NextResponse.json({ data: { text: json?.text || "" } });
  } catch {
    return NextResponse.json({ error: { message: "Transcription failed." } }, { status: 500 });
  }
}
