import { NextResponse } from "next/server";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";
import { hashPhone, normalizePhone } from "~/lib/contacts";

type FirebaseLookupUser = {
  localId?: string;
  email?: string;
  displayName?: string;
};

async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseLookupUser | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    },
  );

  if (!res.ok) return null;
  const json = (await res.json()) as { users?: FirebaseLookupUser[] };
  return json.users?.[0] ?? null;
}

function jsonError(message: string, status = 400, code = "bad_request") {
  return NextResponse.json({ error: { message, code } }, { status });
}

export async function POST(request: Request) {
  if (!isSupabaseConfiguredSafe()) {
    return jsonError(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      503,
      "not_configured",
    );
  }

  let body: { idToken?: string; fullName?: string; phone?: string } | null = null;
  try {
    body = (await request.json()) as { idToken?: string; fullName?: string; phone?: string };
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  if (!idToken) return jsonError("Missing Firebase ID token.", 401, "unauthorized");

  const fbUser = await verifyFirebaseIdToken(idToken);
  if (!fbUser?.localId) return jsonError("Invalid Firebase session.", 401, "unauthorized");

  const db = getAdminClient();
  const email = fbUser.email?.trim().toLowerCase() || null;
  const fullName =
    (typeof body?.fullName === "string" && body.fullName.trim()) ||
    fbUser.displayName?.trim() ||
    (email ? email.split("@")[0] : null);

  const phoneRaw = typeof body?.phone === "string" ? body.phone : "";
  const normalizedPhone = phoneRaw ? normalizePhone(phoneRaw) : null;
  const phoneHash = normalizedPhone ? safeHashPhone(normalizedPhone) : null;

  // Try to find existing profile by firebase_uid, then email.
  let profile: Record<string, unknown> | null = null;

  profile = await findProfile(db, "firebase_uid", fbUser.localId);
  if (!profile && email) profile = await findProfile(db, "email", email);

  const patch: Record<string, unknown> = {
    firebase_uid: fbUser.localId,
    ...(email ? { email } : {}),
    ...(fullName ? { full_name: fullName } : {}),
    ...(normalizedPhone ? { phone: normalizedPhone } : {}),
    ...(phoneHash ? { phone_hash: phoneHash } : {}),
    updated_at: new Date().toISOString(),
  };

  if (profile?.id) {
    const { data, error } = await db
      .from("profiles")
      .update(patch)
      .eq("id", profile.id)
      .select("*")
      .maybeSingle();
    if (!error && data) profile = data as Record<string, unknown>;
  } else {
    // Insert. If schema doesn't have firebase_uid/email columns, retry with minimal fields.
    const insertPayload: Record<string, unknown> = {
      id: fbUser.localId.length >= 32 ? undefined : undefined,
      ...patch,
    };
    // Prefer inserting with id = firebase_uid only if it looks UUID-like; otherwise omit id and let DB default.
    const uuidLike = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fbUser.localId);
    if (uuidLike) insertPayload.id = fbUser.localId;

    let { data, error } = await db.from("profiles").insert(insertPayload).select("*").maybeSingle();

    if (error) {
      // Retry without optional columns that may not exist.
      const minimal: Record<string, unknown> = {
        ...(uuidLike ? { id: fbUser.localId } : {}),
        ...(fullName ? { full_name: fullName } : {}),
        ...(normalizedPhone ? { phone: normalizedPhone } : {}),
        ...(phoneHash ? { phone_hash: phoneHash } : {}),
      };
      const retry = await db.from("profiles").insert(minimal).select("*").maybeSingle();
      data = retry.data;
      error = retry.error;

      // If insert failed due to duplicate/conflict, try to find by email/phone_hash.
      if (error) {
        if (email) profile = await findProfile(db, "email", email);
        if (!profile && phoneHash) profile = await findProfile(db, "phone_hash", phoneHash);
        if (profile?.id) {
          const upd = await db.from("profiles").update({
            ...(fullName ? { full_name: fullName } : {}),
            ...(normalizedPhone ? { phone: normalizedPhone } : {}),
            ...(phoneHash ? { phone_hash: phoneHash } : {}),
          }).eq("id", profile.id).select("*").maybeSingle();
          profile = (upd.data as Record<string, unknown> | null) ?? profile;
        } else {
          // Return success even if profile table schema differs; auth is fixed and DB link attempted.
          return NextResponse.json({
            data: {
              linked: false,
              firebase_uid: fbUser.localId,
              email,
              full_name: fullName,
              phone: normalizedPhone,
              warning: "Signed in with Firebase, but Supabase profile row could not be created (schema mismatch).",
            },
          });
        }
      } else {
        profile = data as Record<string, unknown> | null;
      }
    } else {
      profile = data as Record<string, unknown> | null;
    }
  }

  return NextResponse.json({
    data: {
      linked: true,
      firebase_uid: fbUser.localId,
      email,
      profile,
    },
  });
}

function isSupabaseConfiguredSafe() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function safeHashPhone(phone: string): string | null {
  try {
    return hashPhone(phone);
  } catch {
    return null;
  }
}

async function findProfile(
  db: ReturnType<typeof getAdminClient>,
  column: string,
  value: string,
): Promise<Record<string, unknown> | null> {
  try {
    const { data } = await db.from("profiles").select("*").eq(column, value).maybeSingle();
    return (data as Record<string, unknown> | null) ?? null;
  } catch {
    return null;
  }
}
