import { jsonOk } from "~/lib/api/helpers";
export async function POST() { return jsonOk({ matches: [], localOnly: true }); }