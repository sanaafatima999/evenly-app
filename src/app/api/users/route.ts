import { asString, getAuthUser, jsonError, jsonOk, readJson } from "~/lib/api/helpers";

// GET /api/users - the signed-in user's profile
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk({
    id: auth.user.id,
    email: (auth.user as { email?: string }).email ?? null,
    full_name: "You",
    upi_vpa: null,
    phone: null,
  });
}

// DELETE /api/users - delete the signed-in user's account (local/frontend-only)
export async function DELETE() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  return jsonOk({ deleted: true, localOnly: true });
}

// POST /api/users - update the signed-in user's profile (local/frontend-only)
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  return jsonOk({
    id: auth.user.id,
    full_name: asString(body.fullName ?? body.full_name) ?? null,
    phone: asString(body.phone) ?? null,
    upi_vpa: asString(body.upiVpa ?? body.upi_vpa) ?? null,
    localOnly: true,
  });
}