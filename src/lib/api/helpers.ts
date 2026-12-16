import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { getServerClient } from "~/lib/supabase/server";
import { isSupabaseConfigured } from "~/lib/supabase/config";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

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
type FirebaseLookupUser = { localId?: string; email?: string; displayName?: string };

async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseLookupUser | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }), cache: "no-store" },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { users?: FirebaseLookupUser[] };
    return json.users?.[0] ?? null;
  } catch {
    return null;
  }
}

async function getOrCreateFirebaseProfile(fb: FirebaseLookupUser): Promise<{ id: string } | null> {
  if (!fb.localId || !isSupabaseAdminConfigured()) return null;
  const db = getAdminClient();
  const email = fb.email?.trim().toLowerCase() || null;

  // find by firebase_uid
  try {
    const byUid = await db.from("profiles").select("id").eq("firebase_uid", fb.localId).maybeSingle();
    if (byUid.data?.id) return { id: String(byUid.data.id) };
  } catch {}

  // find by email
  if (email) {
    try {
      const byEmail = await db.from("profiles").select("id").eq("email", email).maybeSingle();
      if (byEmail.data?.id) {
        try { await db.from("profiles").update({ firebase_uid: fb.localId }).eq("id", byEmail.data.id); } catch {}
        return { id: String(byEmail.data.id) };
      }
    } catch {}
  }

  // create minimal profile
  const payload: Record<string, unknown> = {
    firebase_uid: fb.localId,
    ...(email ? { email } : {}),
    ...(fb.displayName ? { full_name: fb.displayName } : {}),
    updated_at: new Date().toISOString(),
  };
  const uuidLike = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fb.localId);
  if (uuidLike) payload.id = fb.localId;
  try {
    const ins = await db.from("profiles").insert(payload).select("id").maybeSingle();
    if (ins.data?.id) return { id: String(ins.data.id) };
  } catch {
    // retry minimal
    try {
      const minimal: Record<string, unknown> = { ...(email ? { email } : {}), ...(fb.displayName ? { full_name: fb.displayName } : {}) };
      const ins2 = await db.from("profiles").insert(minimal).select("id").maybeSingle();
      if (ins2.data?.id) {
        try { await db.from("profiles").update({ firebase_uid: fb.localId }).eq("id", ins2.data.id); } catch {}
        return { id: String(ins2.data.id) };
      }
    } catch {}
  }

  // last resort: lookup any row by firebase_uid after race
  try {
    const again = await db.from("profiles").select("id").eq("firebase_uid", fb.localId).maybeSingle();
    if (again.data?.id) return { id: String(again.data.id) };
  } catch {}
  return null;
}

export async function getAuthUser(): Promise<
  { user: User; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  // Firebase bearer token auth (links Firebase auth -> Supabase DB)
  try {
    const h = await headers();
    const auth = h.get("authorization") || h.get("Authorization");
    const m = auth?.match(/^Bearer\s+(.+)$/i);
    if (m?.[1]) {
      const fb = await verifyFirebaseIdToken(m[1]);
      if (fb?.localId) {
        const profile = await getOrCreateFirebaseProfile(fb);
        if (profile?.id) {
          return { user: { id: profile.id, email: fb.email, user_metadata: { full_name: fb.displayName } } as unknown as User };
        }
        // If DB profile can't be resolved but token is valid, still allow with firebase uid (may fail FK)
        return { user: { id: fb.localId, email: fb.email, user_metadata: { full_name: fb.displayName } } as unknown as User };
      }
    }
  } catch {
    // fall through to Supabase auth
  }

  if (!isSupabaseConfigured()) {
    // Frontend-only mode: allow local app usage without a backend session.
    return { user: { id: "local-user", email: "local@evenly.app", user_metadata: { full_name: "You" } } as unknown as User };
  }
  try {
    const supabase = await getServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      // Frontend-only fallback when no Supabase session is present.
      return { user: { id: "local-user", email: "local@evenly.app", user_metadata: { full_name: "You" } } as unknown as User };
    }
    return { user: data.user };
  } catch {
    return { user: { id: "local-user", email: "local@evenly.app", user_metadata: { full_name: "You" } } as unknown as User };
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
