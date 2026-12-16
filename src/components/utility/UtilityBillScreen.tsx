"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import UPIPaymentSheet from "~/components/utility/upi/UPIPaymentSheet";

export type UtilityProvider = { id: string; name: string; note?: string };
export type UtilityField = { key: string; label: string; placeholder: string; type?: string; maxLength?: number };

export default function UtilityBillScreen({
  title,
  subtitle,
  searchPlaceholder,
  providers,
  fields,
  amountLabel = "Amount (₹)",
  quickAmounts,
  backHref = "/home",
  myLabel,
}: {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  providers: UtilityProvider[];
  fields: UtilityField[];
  amountLabel?: string;
  quickAmounts?: number[];
  backHref?: string;
  myLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<UtilityProvider | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [amount, setAmount] = useState("");
  const [fetched, setFetched] = useState<null | { name: string; due: string; amount: number }>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keypad, setKeypad] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return providers;
    return providers.filter((p) => p.name.toLowerCase().includes(q) || (p.note ?? "").toLowerCase().includes(q));
  }, [providers, query]);

  const canFetch = selected && fields.every((f) => (values[f.key] ?? "").trim().length > 0);

  const handleFetch = () => {
    setError(null);
    if (!canFetch || !selected) { setError("Select a provider and fill in the required details."); return; }
    // Simulated bill fetch (no real provider integration). Clearly shown as demo.
    const mockAmount = amount ? Number(amount) : 1250;
    setFetched({ name: "Account holder", due: "Due in 5 days", amount: mockAmount > 0 ? mockAmount : 1250 });
    if (!amount) setAmount(String(mockAmount > 0 ? mockAmount : 1250));
  };

  const handlePay = () => {
    setError(null);
    const amt = Number(amount);
    if (!selected) { setError("Select a provider first."); return; }
    if (!amt || amt <= 0) { setError("Enter a valid amount."); return; }
    setPayOpen(true);
  };

  return (
    <div className="home-screen">
      <div className="home-ambient" aria-hidden="true">
        <span className="home-orb home-orb--one" />
        <span className="home-orb home-orb--two" />
      </div>
      <div className="profile-inner" style={{ paddingBottom: 40 }}>
        <header className="profile-topbar">
          <Link href={backHref} className="profile-back" aria-label="Go back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <h1 className="profile-topbar-title" style={{ fontSize: 20 }}>{title}</h1>
          {myLabel ? <span style={{ fontSize: 12, fontWeight: 700, color: "#0b1444", background: "rgba(11,20,68,0.06)", padding: "6px 10px", borderRadius: 999 }}>{myLabel}</span> : <span />}
        </header>

        <p style={{ margin: "0 0 16px", color: "#6f5a4b", fontSize: 14, lineHeight: 1.5 }}>{subtitle}</p>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            inputMode={keypad ? "numeric" : "text"}
            style={{ flex: 1, padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(28,43,74,0.14)", background: "#fff", fontSize: 14, color: "#0b1444" }}
          />
          <button type="button" onClick={() => setKeypad((k) => !k)} aria-label="Toggle numeric keypad" title="Toggle numeric keypad"
            style={{ padding: "0 14px", borderRadius: 14, border: "1px solid rgba(28,43,74,0.14)", background: keypad ? "#0b1444" : "#fff", color: keypad ? "#fff" : "#0b1444", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            123
          </button>
        </div>

        <div style={{ marginBottom: 18 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "#8b7d72", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>All providers</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto", paddingRight: 4 }}>
            {filtered.map((p) => (
              <button key={p.id} type="button" onClick={() => { setSelected(p); setFetched(null); setError(null); }}
                style={{ textAlign: "left", padding: "12px 14px", borderRadius: 14, border: selected?.id === p.id ? "2px solid #0b1444" : "1px solid rgba(28,43,74,0.1)", background: selected?.id === p.id ? "#f7f4ff" : "#fff", cursor: "pointer" }}>
                <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#0b1444" }}>{p.name}</span>
                {p.note && <span style={{ display: "block", fontSize: 12, color: "#7a6a60", marginTop: 2 }}>{p.note}</span>}
              </button>
            ))}
            {filtered.length === 0 && <p style={{ fontSize: 13, color: "#8b7d72", padding: "8px 0" }}>No providers match your search.</p>}
          </div>
        </div>

        {selected && (
          <div style={{ background: "#fff", border: "1px solid rgba(28,43,74,0.1)", borderRadius: 18, padding: 16, marginBottom: 16 }}>
            <p style={{ fontSize: 14, fontWeight: 800, color: "#0b1444", margin: "0 0 12px" }}>{selected.name}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {fields.map((f) => (
                <label key={f.key} style={{ display: "block" }}>
                  <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6f5a4b", marginBottom: 6 }}>{f.label}</span>
                  <input
                    value={values[f.key] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    type={f.type ?? "text"}
                    maxLength={f.maxLength}
                    inputMode={keypad ? "numeric" : undefined}
                    style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.14)", fontSize: 14, color: "#0b1444", boxSizing: "border-box" }}
                  />
                </label>
              ))}
              <label style={{ display: "block" }}>
                <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6f5a4b", marginBottom: 6 }}>{amountLabel}</span>
                <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Enter amount" inputMode="numeric"
                  style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.14)", fontSize: 14, color: "#0b1444", boxSizing: "border-box" }} />
              </label>
              {quickAmounts && quickAmounts.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {quickAmounts.map((qa) => (
                    <button key={qa} type="button" onClick={() => setAmount(String(qa))}
                      style={{ padding: "8px 12px", borderRadius: 999, border: "1px solid rgba(28,43,74,0.14)", background: amount === String(qa) ? "#0b1444" : "#fff", color: amount === String(qa) ? "#fff" : "#0b1444", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                      ₹{qa.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {fetched && (
              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "#f8f6f2", fontSize: 13, color: "#4a3f38" }}>
                <p style={{ margin: 0, fontWeight: 700, color: "#0b1444" }}>Bill fetched (demo)</p>
                <p style={{ margin: "4px 0 0" }}>{fetched.name} · {fetched.due}</p>
                <p style={{ margin: "4px 0 0" }}>Payable: <strong>₹{fetched.amount.toLocaleString("en-IN")}</strong></p>
              </div>
            )}

            {error && <p role="alert" style={{ marginTop: 10, color: "#b42318", fontSize: 13 }}>{error}</p>}

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="button" onClick={handleFetch} style={{ flex: 1, padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.16)", background: "#fff", color: "#0b1444", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                Fetch bill
              </button>
              <button type="button" onClick={handlePay} style={{ flex: 1, padding: "12px 14px", borderRadius: 12, border: "none", background: "#0b1444", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                Proceed to pay
              </button>
            </div>
            <p style={{ marginTop: 10, fontSize: 11, color: "#8b7d72", lineHeight: 1.4 }}>
              Demo mode: bill details are simulated. No real money is moved without a configured UPI provider.
            </p>
          </div>
        )}
      </div>

      <UPIPaymentSheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        billerName={selected?.name ?? "Biller"}
        billerId={Object.values(values).filter(Boolean).join(" · ") || "—"}
        amount={Number(amount) || 0}
        onSuccess={() => setPayOpen(false)}
      />
    </div>
  );
}
