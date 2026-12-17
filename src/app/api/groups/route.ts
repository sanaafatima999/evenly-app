import { jsonOk } from "~/lib/api/helpers";
export async function GET() { return jsonOk([]); }
export async function POST() { return jsonOk({ id: `local-group-${Date.now()}`, localOnly: true }); }