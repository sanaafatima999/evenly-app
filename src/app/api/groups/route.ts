import {
  asString,
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
  readJson,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

async function groupIdsForUser(
  db: ReturnType<typeof getAdminClient>,
  userId: string,
): Promise<string[]> {
  const { data } = await db
    .from("group_members")
    .select("group_id")
    .eq("user_id", userId);
  return (data ?? []).map((row: { group_id: string }) => row.group_id);
}

// GET /api/groups — groups the user belongs to
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const ids = await groupIdsForUser(db, auth.user.id);
  if (ids.length === 0) return jsonOk([]);

  const { data, error } = await db
    .from("groups")
    .select("*, group_members(user_id, role)")
    .in("id", ids)
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk(data);
}

// POST /api/groups — create a group
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");

  const name = asString(body.name);
  if (!name) return jsonError("Group name is required.");

  const memberIds = Array.isArray(body.memberIds)
    ? (body.memberIds as unknown[]).filter(
        (v): v is string => typeof v === "string" && v.length > 0,
      )
    : [];

  const db = getAdminClient();
  const { data: group, error } = await db
    .from("groups")
    .insert({ name, created_by: auth.user.id })
    .select("*")
    .single();
  if (error) return jsonError(error.message, 500, "db_error");

  const rows = [
    { group_id: group.id, user_id: auth.user.id, role: "owner" },
    ...Array.from(new Set(memberIds))
      .filter((id) => id !== auth.user.id)
      .map((id) => ({ group_id: group.id, user_id: id, role: "member" })),
  ];

  const { error: memberError } = await db.from("group_members").insert(rows);
  if (memberError) {
    await db.from("groups").delete().eq("id", group.id);
    return jsonError(memberError.message, 500, "db_error");
  }

  return jsonOk(group, 201);
}

// PUT /api/groups — rename a group (owner only)
export async function PUT(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const id = asString(body.id);
  const name = asString(body.name);
  if (!id || !name) return jsonError("Group id and name are required.");

  const db = getAdminClient();
  const { data, error } = await db
    .from("groups")
    .update({ name })
    .eq("id", id)
    .eq("created_by", auth.user.id)
    .select("*")
    .maybeSingle();
  if (error) return jsonError(error.message, 500, "db_error");
  if (!data) return jsonError("Group not found or not yours.", 404, "not_found");
  return jsonOk(data);
}

// DELETE /api/groups — delete a group (owner only)
export async function DELETE(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  const id = asString(body.id);
  if (!id) return jsonError("Group id is required.");

  const db = getAdminClient();
  const { error } = await db
    .from("groups")
    .delete()
    .eq("id", id)
    .eq("created_by", auth.user.id);
  if (error) return jsonError(error.message, 500, "db_error");
  return jsonOk({ id });
}
