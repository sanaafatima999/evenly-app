import { getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";
import { parseExpenseLocally } from "~/lib/ai/local-parse";

export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const transcript = typeof body.transcript === "string" ? body.transcript : "";
  if (!transcript.trim()) {
    return jsonError("No speech was captured. Try again closer to the microphone.", 400, "empty_transcript");
  }
  return jsonOk(parseExpenseLocally(transcript));
}
