import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getServerClient } from "~/lib/supabase/server";
import { isSupabaseConfigured } from "~/lib/supabase/config";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(message: string, status = 400, code = "bad_request") {
  return NextResponse.json({ error: { message, code } }, { status });
}

export const notConfigured = () =>
  jsonError(
    "Backend not configured. Add Supabase environment variables (see .env.example).",
    503,
    "not_configured",
  );
export const unauthorized = () =>
  jsonError("Authentication required.", 401, "unauthorized");
export const forbidden = () =>
  jsonError("You do not have access to this resource.", 403, "forbidden");
export const notFound = () => jsonError("Not found.", 404, "not_found");

/**
 * Resolves the authenticated Supabase user for a route handler.
 * Returns `{ user }` on success or `{ error }` (a ready NextResponse) on failure.
 */
export async function getAuthUser(): Promise<
  { user: User; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  if (!isSupabaseConfigured()) return { error: notConfigured() };
  try {
    const supabase = await getServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { error: unauthorized() };
    return { user: data.user };
  } catch {
    return { error: notConfigured() };
  }
}

/** Convert a rupee amount to integer paise, rejecting invalid/zero values. */
export function toMinor(value: unknown): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export function fromMinor(minor: number): number {
  return minor / 100;
}

/** Safely read a JSON body, returning null on malformed input. */
export async function readJson<T = unknown>(
  request: Request,
): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
