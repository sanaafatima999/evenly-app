import { jsonOk, notFound } from "~/lib/api/helpers";
export async function GET() { return notFound(); }
export async function PATCH() { return jsonOk({ localOnly: true }); }