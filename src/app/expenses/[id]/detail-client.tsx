"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

interface Participant {
  id: string;
  user_id: string | null;
  display_name: string;
  share_minor: number;
  settled_minor: number;
  status: "pending" | "partial" | "paid" | "invited";
  is_creator: boolean;
}

interface Item {
  id: string;
  name: string;
  amount_minor: number;
  assignedParticipantIds: string[];
}

interface BillDetail {
  bill: {
    id: string;
    owner_id: string;
    merchant_name: string | null;
    bill_total_minor: number;
    currency: string;
    category: string | null;
    expense_date: string | null;
    split_mode: "equal" | "unequal" | "item";
    tax_minor: number;
    service_minor: number;
    tip_minor: number;
    other_minor: number;
    status: string;
    created_at: string;
  };
  items: Item[];
  participants: Participant[];
  imageUrl: string | null;
  settlements: {
    id: string;
    from_user: string;
    to_user: string;
    amount_minor: number;
    status: string;
    note: string | null;
    created_at: string;
  }[];
  viewer: {
    isOwner: boolean;
    participant: Participant | null;
  };
}

function inr(minor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

const MODE_LABEL: Record<string, string> = {
  equal: "Equal split",
  unequal: "Unequal split",
  item: "Split by item",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  partial: "Partially paid",
  paid: "Paid",
  invited: "Invited",
};

export default function ExpenseDetailClient({ id }: { id: string }) {
  const [detail, setDetail] = useState<BillDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [reminding, setReminding] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const applyFetch = useCallback(
    (promise: Promise<BillDetail | null>) => {
      promise
        .then((data) => {
          setDetail(data);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(
            err instanceof Error ? err.message : "Could not load this expense.",
          );
        })
        .finally(() => setLoading(false));
    },
    [],
  );

  useEffect(() => {
    if (!id) return;
    applyFetch(
      fetch(`/api/bills/${id}`).then(async (response) => {
        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            json?.error?.message ?? "Could not load this expense.",
          );
        }
        return (json?.data ?? null) as BillDetail | null;
      }),
    );
  }, [id, applyFetch]);

  const retry = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    applyFetch(
      fetch(`/api/bills/${id}`).then(async (response) => {
        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            json?.error?.message ?? "Could not load this expense.",
          );
        }
        return (json?.data ?? null) as BillDetail | null;
      }),
    );
  }, [id, applyFetch]);

  const participantsById = useMemo(() => {
    const map = new Map<string, Participant>();
    detail?.participants.forEach((participant) => {
      map.set(participant.id, participant);
    });
    return map;
  }, [detail]);

  const participantsByUserId = useMemo(() => {
    const map = new Map<string, Participant>();
    detail?.participants.forEach((participant) => {
      if (participant.user_id) map.set(participant.user_id, participant);
    });
    return map;
  }, [detail]);

  const outstanding = detail?.viewer.participant
    ? detail.viewer.participant.share_minor -
      detail.viewer.participant.settled_minor
    : 0;

  const payViaUpi = useCallback(async () => {
    if (!id) return;
    setPaying(true);
    try {
      const response = await fetch("/api/payments/upi/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billId: id }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(json?.error?.message ?? "UPI settlement is unavailable.");
      }
      const uri = json?.data?.upiUri as string | undefined;
      if (!uri) throw new Error("UPI settlement is unavailable.");

      // Open the user's UPI app. Status is only updated by the provider webhook.
      window.location.href = uri;
      showToast("Finish the payment in your UPI app. Status updates after confirmation.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "UPI settlement is unavailable.");
    } finally {
      setPaying(false);
    }
  }, [id, showToast]);

  const sendReminder = useCallback(async () => {
    if (!id) return;
    setReminding(true);
    try {
      const response = await fetch(`/api/bills/${id}/remind`, {
        method: "POST",
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(json?.error?.message ?? "Could not send a reminder.");
      }
      const reminded = json?.data?.reminded ?? 0;
      showToast(
        reminded === 0
          ? "Everyone has already settled"
          : `Reminder sent to ${reminded} ${reminded === 1 ? "person" : "people"}`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not send a reminder.");
    } finally {
      setReminding(false);
    }
  }, [id, showToast]);

  return (
    <main className="expense-page">
      <header className="expense-topbar">
        <Link href="/home" className="expense-back" aria-label="Back to home">
          ←
        </Link>
        <span className="expense-topbar-title">Expense details</span>
        <span className="expense-topbar-spacer" aria-hidden="true" />
      </header>

      {loading && <p className="expense-state">Loading expense…</p>}

      {!loading && error && (
        <div className="expense-state">
          <p>{error}</p>
          <button type="button" className="expense-secondary" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && detail && (
        <>
          <section className="expense-hero">
            {detail.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={detail.imageUrl}
                alt="Original bill"
                className="expense-hero-image"
              />
            ) : (
              <div className="expense-hero-image expense-hero-image--empty">
                No bill image
              </div>
            )}
            <div className="expense-hero-body">
              <span className="expense-hero-eyebrow">
                {MODE_LABEL[detail.bill.split_mode] ?? "Split"}
                {detail.bill.category ? ` · ${detail.bill.category}` : ""}
              </span>
              <h1 className="expense-hero-title">
                {detail.bill.merchant_name ?? "Scanned bill"}
              </h1>
              <p className="expense-hero-total">
                {inr(detail.bill.bill_total_minor)}
              </p>
              <p className="expense-hero-meta">
                {new Date(
                  detail.bill.expense_date
                    ? `${detail.bill.expense_date}T00:00:00`
                    : detail.bill.created_at,
                ).toLocaleDateString("en-IN", {
                  dateStyle: "medium",
                  ...(detail.bill.expense_date
                    ? {}
                    : { timeStyle: "short" as const }),
                })}
              </p>
            </div>
          </section>

          <section className="expense-card">
            <div className="expense-card-head">
              <h2>Breakdown</h2>
              <span className="expense-pill">
                {detail.participants.length}{" "}
                {detail.participants.length === 1 ? "person" : "people"}
              </span>
            </div>

            {detail.items.length > 0 && (
              <ul className="expense-items">
                {detail.items.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.assignedParticipantIds
                          .map(
                            (pid) => participantsById.get(pid)?.display_name,
                          )
                          .filter(Boolean)
                          .join(", ") || "Shared by everyone"}
                      </small>
                    </div>
                    <span>{inr(item.amount_minor)}</span>
                  </li>
                ))}
              </ul>
            )}

            {(detail.bill.tax_minor > 0 ||
              detail.bill.service_minor > 0 ||
              detail.bill.tip_minor > 0 ||
              detail.bill.other_minor > 0) && (
              <div className="expense-charges">
                {detail.bill.tax_minor > 0 && (
                  <span>Tax {inr(detail.bill.tax_minor)}</span>
                )}
                {detail.bill.service_minor > 0 && (
                  <span>Service {inr(detail.bill.service_minor)}</span>
                )}
                {detail.bill.tip_minor > 0 && (
                  <span>Tip {inr(detail.bill.tip_minor)}</span>
                )}
                {detail.bill.other_minor > 0 && (
                  <span>Other {inr(detail.bill.other_minor)}</span>
                )}
              </div>
            )}
          </section>

          <section className="expense-card">
            <div className="expense-card-head">
              <h2>Who owes what</h2>
              <span className="expense-pill">
                Paid by{" "}
                {detail.participants.find((p) => p.is_creator)?.display_name ??
                  "owner"}
              </span>
            </div>

            <ul className="expense-people">
              {detail.participants.map((participant) => {
                const pending = participant.share_minor - participant.settled_minor;
                return (
                  <li key={participant.id}>
                    <span className="expense-avatar">
                      {initialsOf(participant.display_name)}
                    </span>
                    <div className="expense-person-info">
                      <strong>
                        {participant.display_name}
                        {participant.is_creator && (
                          <em className="expense-em">paid</em>
                        )}
                      </strong>
                      <small>
                        {participant.status === "paid"
                          ? "Settled"
                          : pending > 0
                            ? `${inr(pending)} pending`
                            : STATUS_LABEL[participant.status]}
                      </small>
                    </div>
                    <div className="expense-person-amount">
                      <strong>{inr(participant.share_minor)}</strong>
                      <span
                        className={`expense-status is-${participant.status}`}
                      >
                        {STATUS_LABEL[participant.status]}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {detail.viewer.isOwner ? (
            <button
              type="button"
              className="expense-primary"
              onClick={sendReminder}
              disabled={reminding}
            >
              {reminding ? "Sending…" : "Send payment reminders"}
            </button>
          ) : (
            outstanding > 0 && (
              <button
                type="button"
                className="expense-primary"
                onClick={payViaUpi}
                disabled={paying}
              >
                {paying ? "Opening UPI…" : `Settle ${inr(outstanding)} via UPI`}
              </button>
            )
          )}

          <section className="expense-card">
            <div className="expense-card-head">
              <h2>Transaction history</h2>
            </div>
            {detail.settlements.length === 0 ? (
              <p className="expense-empty">
                No payments recorded yet. Settlements appear here only after the
                UPI provider confirms them.
              </p>
            ) : (
              <ul className="expense-history">
                {detail.settlements.map((settlement) => (
                  <li key={settlement.id}>
                    <div>
                      <strong>
                        {settlement.from_user === detail.bill.owner_id
                          ? "Owner"
                          : participantsByUserId.get(settlement.from_user)
                              ?.display_name ?? "Participant"}
                      </strong>
                      <small>
                        {new Date(settlement.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </small>
                    </div>
                    <div className="expense-history-amount">
                      <strong>{inr(settlement.amount_minor)}</strong>
                      <span className={`expense-status is-${settlement.status}`}>
                        {settlement.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Link href="/home" className="expense-secondary expense-home-link">
            Back to home
          </Link>
        </>
      )}

      {toast && (
        <div className="expense-toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
