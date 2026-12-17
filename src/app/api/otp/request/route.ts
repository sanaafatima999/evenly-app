import { jsonError } from "~/lib/api/helpers";
export async function POST() { return jsonError("OTP backend is not configured in frontend-only mode.", 503, "not_configured"); }