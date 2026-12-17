import { NextResponse } from "next/server";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(message: string, status = 400, code = "bad_request") {
  return NextResponse.json({ error: { message, code } }, { status });
}

export const notConfigured = () =>
  jsonError("Backend not configured.", 503, "not_configured");
export const unauthorized = () =>
  jsonError("Authentication required.", 401, "unauthorized");
export const forbidden = () =>
  jsonError("You do not have access to this resource.", 403, "forbidden");
export const notFound = () => jsonError("Not found.", 404, "not_found");

/**
 * Frontend-only auth shim. Returns a local user so API routes can work without
 * a backend auth provider.
 */
export async function getAuthUser(): Promise<
  { user: { id: string; email?: string; user_metadata?: Record<string, unknown> }; error?: undefined } |
  { user?: undefined; error: NextResponse }
> {
  return { user: { id: "local-user", email: "local@evenly.app", user_metadata: { full_name: "You" } } };
}

/** Convert a rupee amount to integer paise, rejecting invalid/zero values. */
export function toMinor(value: unknown): number | null {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric * 100);
}

/** Safely read and parse a JSON request body. */
export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}