import {
  forbidden,
  jsonError,
  jsonOk,
  notFound,
  readJson,
  unauthorized,
} from "~/lib/api/helpers";
import {
  canSeeSplit,
  getSessionUser,
  mapSplitForUser,
} from "~/lib/server/auth";
import {
  addNotification,
  formatInrMinor,
  readDb,
  withDb,
} from "~/lib/server/store";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/splits/[id] — only people involved in the split can read it. */
export async function GET(_request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const db = await readDb();
  const split = db.splits.find((entry) => entry.id === id);
  if (!split) return notFound();
  if (!canSeeSplit(split, user.id)) return forbidden();
  return jsonOk(mapSplitForUser(split, user.id, db));
}

/**
 * PATCH /api/splits/[id] — manually record a settlement after the money has
 * already changed hands outside Evenly (UPI app or cash). Evenly never moves
 * money; this only updates the record.
 */
export async function PATCH(request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return jsonError("Invalid JSON body.");
  if (body.action !== "settle") {
    return jsonError("Unsupported action.");
  }

  const via =
    body.via === "cash" ? "cash" : typeof body.via === "string" ? body.via.slice(0, 16) : "upi";
  const appName =
    typeof body.appName === "string" && body.appName.trim()
      ? body.appName.trim().slice(0, 30)
      : null;
  const viaLabel = via === "cash" ? "cash" : appName ? `via ${appName}` : "via UPI app";

  const result = await withDb((db) => {
    const split = db.splits.find((entry) => entry.id === id);
    if (!split) return { status: "not_found" as const };
    if (!canSeeSplit(split, user.id)) return { status: "forbidden" as const };

    const now = new Date().toISOString();
    if (split.paidByUserId === user.id) {
      // The payer records that the debt was settled (received or written off).
      for (const share of split.shares) {
        if (share.settled || share.userId === user.id) continue;
        share.settled = true;
        share.settledVia = viaLabel;
        share.settledAt = now;
        if (share.userId) {
          addNotification(
            db,
            share.userId,
            "Marked as settled",
            `${user.name} recorded “${split.title}” as settled (${viaLabel}).`,
          );
        }
      }
    } else {
      // A participant can only mark their own share as paid.
      const mine = split.shares.find((share) => share.userId === user.id);
      if (!mine) return { status: "forbidden" as const };
      const wasSettled = mine.settled;
      mine.settled = true;
      mine.settledVia = viaLabel;
      mine.settledAt = now;
      if (!wasSettled && split.paidByUserId !== user.id) {
        addNotification(
          db,
          split.paidByUserId,
          "Payment recorded",
          `${user.name} recorded paying ${formatInrMinor(mine.amountMinor)} for “${split.title}” (${viaLabel}).`,
        );
      }
    }
    return {
      status: "ok" as const,
      split: mapSplitForUser(split, user.id, db),
    };
  });

  if (result.status === "not_found") return notFound();
  if (result.status === "forbidden") return forbidden();
  return jsonOk({ split: result.split });
}

/** DELETE /api/splits/[id] — only the payer can delete their recorded split. */
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await params;
  const result = await withDb((db) => {
    const split = db.splits.find((entry) => entry.id === id);
    if (!split) return "not_found" as const;
    if (split.paidByUserId !== user.id) return "forbidden" as const;
    db.splits = db.splits.filter((entry) => entry.id !== id);
    return "ok" as const;
  });
  if (result === "not_found") return notFound();
  if (result === "forbidden") return forbidden();
  return jsonOk({ deleted: true });
}
