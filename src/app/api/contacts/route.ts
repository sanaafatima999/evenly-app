import { getAuthUser, jsonOk } from "~/lib/api/helpers";

export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk([]);
}

export async function POST() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk({ synced: 0, localOnly: true });
}