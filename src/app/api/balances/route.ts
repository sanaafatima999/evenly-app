import {
  getAuthUser,
  jsonError,
  jsonOk,
  notConfigured,
} from "~/lib/api/helpers";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

interface BalanceRow {
  creditor: string;
  debtor: string;
  net_minor: number;
  counterpart?: { id: string; full_name: string | null; avatar_url: string | null };
}

// GET /api/balances — outstanding balances derived from the expense ledger
export async function GET() {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;
  if (!isSupabaseAdminConfigured()) return notConfigured();

  const db = getAdminClient();
  const { data, error } = await db
    .from("pair_balances")
    .select("creditor, debtor, net_minor")
    .or(`creditor.eq.${auth.user.id},debtor.eq.${auth.user.id}`)
    .neq("net_minor", 0);

  if (error) return jsonError(error.message, 500, "db_error");

  const rows = (data ?? []) as BalanceRow[];
  const counterpartIds = Array.from(
    new Set(
      rows.map((row) =>
        row.creditor === auth.user.id ? row.debtor : row.creditor,
      ),
    ),
  );

  const { data: profiles } = counterpartIds.length
    ? await db
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", counterpartIds)
    : { data: [] as BalanceRow["counterpart"][] };

  const profileById = new Map<
    string,
    NonNullable<BalanceRow["counterpart"]>
  >();
  for (const profile of profiles ?? []) {
    if (profile) profileById.set(profile.id as string, profile);
  }

  const youAreOwed: BalanceRow[] = [];
  const youOwe: BalanceRow[] = [];

  for (const row of rows) {
    const youAreCreditor = row.creditor === auth.user.id;
    const counterpartId = youAreCreditor ? row.debtor : row.creditor;
    const enriched: BalanceRow = {
      ...row,
      net_minor: Math.abs(row.net_minor),
      counterpart: profileById.get(counterpartId) ?? {
        id: counterpartId,
        full_name: null,
        avatar_url: null,
      },
    };
    if (youAreCreditor) youAreOwed.push(enriched);
    else youOwe.push(enriched);
  }

  return jsonOk({
    youAreOwed,
    youOwe,
    totalOwedMinor: youAreOwed.reduce((sum, row) => sum + row.net_minor, 0),
    totalOweMinor: youOwe.reduce((sum, row) => sum + row.net_minor, 0),
  });
}
