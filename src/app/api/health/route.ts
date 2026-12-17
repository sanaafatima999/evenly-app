import { jsonOk } from "~/lib/api/helpers";
export async function GET() { return jsonOk({ ok: true, mode: "frontend-only" }); }