import { jsonOk } from "~/lib/api/helpers";
import { getSessionUser } from "~/lib/server/auth";
import { readDb } from "~/lib/server/store";

/**
 * GET /api/users/search?q= — find registered Evenly users by name, email or
 * phone so they can be added to a split. Requires a synced session; returns
 * an empty list in local-only mode.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return jsonOk([]);
  const query = (new URL(request.url).searchParams.get("q") ?? "")
    .trim()
    .toLowerCase();
  if (query.length < 2) return jsonOk([]);

  const digits = query.replace(/[^\d]/g, "");
  const db = await readDb();
  const rows = db.users
    .filter((entry) => {
      if (entry.id === user.id) return false;
      const phoneDigits = (entry.phone ?? "").replace(/[^\d]/g, "");
      return (
        entry.name.toLowerCase().includes(query) ||
        entry.email.toLowerCase().includes(query) ||
        (digits.length >= 4 && phoneDigits.includes(digits))
      );
    })
    .slice(0, 8)
    .map((entry) => ({
      id: entry.id,
      full_name: entry.name,
      avatar_url: null,
      upi_vpa: entry.upiVpa,
    }));

  return jsonOk(rows);
}
