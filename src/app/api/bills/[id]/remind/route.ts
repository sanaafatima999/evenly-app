import { getAuthUser, jsonOk } from "~/lib/api/helpers";

export async function POST(_request: Request, _ctx: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk({ reminded: 0, localOnly: true });
}