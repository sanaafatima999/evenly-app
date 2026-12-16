import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

// GET /api/notifications — the caller's notifications
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const { data, error } = await db
    .from("notifications")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data ?? []);
}

// PATCH /api/notifications — mark one (or all) as read
export async function PATCH(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const db = getAdminClient();
  const readAt = new Date().toISOString();

  if (body.all === true) {
    const { error } = await db
      .from("notifications")
      .update({ read_at: readAt })
      .eq("user_id", auth.user.id)
      .is("read_at", null);
    if (error) return jsonError(error.message, 500, "db_error");
    return jsonOk({ allRead: true });
  }

  const id = typeof body.id === "string" ? body.id : null;
  if (!id) return jsonError("Notification id is required.");

  const { data, error } = await db
    .from("notifications")
    .update({ read_at: readAt })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .maybeSingle();
  if (error) return jsonError(error.message, 500, "db_error");
  if (!data) return jsonError("Notification not found.", 404, "not_found");
  return jsonOk(data);
}
