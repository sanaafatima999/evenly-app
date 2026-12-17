import { NextResponse } from "next/server";
import { getSessionUser } from "~/lib/server/auth";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(message: string, status = 400, code = "bad_request") {
  return NextResponse.json({ error: { message, code } }, { status });
}

export const notConfigured = () =>
  jsonError(
    "Cross-device sync is not configured on this deployment yet.",
    503,
    "not_configured",
  );
export const unauthorized = () =>
  jsonError("Sign in to continue.", 401, "unauthorized");
export const forbidden = () =>
  jsonError("You do not have access to this resource.", 403, "forbidden");
export const notFound = () => jsonError("Not found.", 404, "not_found");

/**
 * Resolve the API user. When a cross-device session cookie is present the real
 * account is returned; otherwise routes fall back to the local-only shim so
 * the app keeps working without the sync backend.
 */
export async function getAuthUser(): Promise<
  {
    user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
      real?: boolean;
    };
    error?: undefined;
  } | {
    user?: undefined;
    error: NextResponse;
  }
> {
  const sessionUser = await getSessionUser();
  if (sessionUser) {
    return {
      user: {
        id: sessionUser.id,
        email: sessionUser.email,
        user_metadata: { full_name: sessionUser.name },
        real: true,
      },
    };
  }
  return {
    user: {
      id: "local-user",
      email: "local@evenly.app",
      user_metadata: { full_name: "You" },
      real: false,
    },
  };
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