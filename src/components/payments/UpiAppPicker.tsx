"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export type UpiTarget = {
  title: string;
  amount: number;
  note?: string;
  payeeVpa?: string;
  /** Name of the person receiving the money (used as `pn` in UPI links). */
  payeeName?: string;
  splitId?: number;
};

type UpiApp = {
  id: string;
  name: string;
  bg: string;
  color: string;
  href: (query: string) => string;
};

const UPI_APPS: UpiApp[] = [
  { id: "phonepe", name: "PhonePe", bg: "#5f259f", color: "#ffffff", href: (q) => `phonepe://pay?${q}` },
  { id: "gpay", name: "Google Pay", bg: "#1a73e8", color: "#ffffff", href: (q) => `tez://upi/pay?${q}` },
  { id: "paytm", name: "Paytm", bg: "#00baf2", color: "#ffffff", href: (q) => `paytmmp://pay?${q}` },
  { id: "bhim", name: "BHIM", bg: "#0b6b4f", color: "#ffffff", href: (q) => `bhim://pay?${q}` },
  { id: "other", name: "Other UPI app", bg: "#F6E7D8", color: "#1a1208", href: (q) => `upi://pay?${q}` },
];

type Props = {
  open: boolean;
  target: UpiTarget | null;
  onClose: () => void;
  onRecordPaid?: (via: "upi" | "cash", appName?: string) => void;
  notify?: (title: string, detail: string) => void;
  showToast?: (message: string) => void;
};

export function buildUpiQuery(amount: number, note: string, payeeVpa?: string, payeeName?: string) {
  const query = new URLSearchParams({
    am: amount.toFixed(2),
    cu: "INR",
    tn: note.slice(0, 50),
  });
  const vpa = payeeVpa?.trim();
  if (vpa) {
    query.set("pa", vpa);
    query.set("pn", (payeeName || "Payment").slice(0, 50));
  }
  return query.toString();
}

export default function UpiAppPicker({ open, target, onClose, onRecordPaid, notify, showToast }: Props) {
  const [amountInput, setAmountInput] = useState("");
  const [vpaInput, setVpaInput] = useState("");
  const [openedApp, setOpenedApp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copyVpa = async () => {
    const vpa = vpaInput.trim();
    if (!vpa) return;
    try {
      await navigator.clipboard?.writeText(vpa);
      setCopied(true);
      showToast?.("UPI ID copied.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast?.("Couldn't copy. Long-press the UPI ID to copy it.");
    }
  };

  const copyUpiLink = async () => {
    if (!valid) { showToast?.("Enter amount first."); return; }
    const link = buildUpiQuery(numeric, note, vpaInput, target?.payeeName?.trim() || "Payment");
    const uri = `upi://pay?${link}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: target?.title || "Evenly payment", text: `UPI payment: ${target?.title || "Split"}`, url: uri });
        return;
      }
      await navigator.clipboard?.writeText(uri);
      showToast?.("UPI link copied.");
    } catch {
      try { await navigator.clipboard?.writeText(uri); showToast?.("UPI link copied."); } catch { showToast?.("Couldn't share. Open your UPI app manually."); }
    }
  };

  useEffect(() => {
    if (!open || !target) return;
    setAmountInput(target.amount > 0 ? String(Math.round(target.amount)) : "");
    setVpaInput(target.payeeVpa || "");
    setOpenedApp(null);
    setCopied(false);
  }, [open, target]);

  const numeric = Number(amountInput);
  const valid = Number.isFinite(numeric) && numeric > 0;
  const note = target?.note || `Evenly: ${target?.title || "Split"}`;

  const launch = (app: UpiApp) => {
    if (!valid) {
      showToast?.("Enter amount first.");
      return;
    }
    const query = buildUpiQuery(
      numeric,
      note,
      vpaInput,
      target?.payeeName?.trim() || "Payment",
    );
    const link = app.href(query);
    setOpenedApp(app.name);
    notify?.(
      `Opening ${app.name}`,
      `${target?.title || "Split"} - Rs ${Math.round(numeric).toLocaleString("en-IN")} - payment happens outside Evenly.`,
    );
    try {
      // Anchor click is the most reliable way to open custom URI schemes on Android.
      const a = document.createElement("a");
      a.href = link;
      a.rel = "noopener noreferrer";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      try {
        window.location.href = link;
      } catch {
        showToast?.(`Could not open ${app.name}. Try "Other UPI app".`);
      }
    }
  };

  return (
    <AnimatePresence>
      {open && target && (
        <motion.div
          className="home-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="home-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            role="dialog"
            aria-modal="true"
            aria-label="Pay with a UPI app"
            style={{ maxHeight: "90dvh", overflowY: "auto" }}
          >
            <span className="home-sheet-grip" aria-hidden="true" />
            <div className="home-sheet-head">
              <div className="home-sheet-heading">
                <span className="home-sheet-eyebrow">Pay outside Evenly</span>
                <h2 className="home-sheet-title">{target.title}</h2>
              </div>
              <button
                type="button"
                className="home-sheet-close"
                onClick={onClose}
                aria-label="Close"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="home-sheet-form">
              <p style={{ margin: 0, fontSize: 13, color: "#6b5a4a", lineHeight: 1.5 }}>
                Choose a UPI app to complete this payment. Evenly won't hold or move money - the app opens outside Evenly with the amount pre-filled.
              </p>

              {target.payeeName && target.payeeName !== "Payment" && (
                <p style={{ margin: 0, fontSize: 12, color: "#6b5a4a", lineHeight: 1.45 }}>
                  Paying <strong>{target.payeeName}</strong>
                  {target.payeeVpa ? " - UPI ID filled in below" : " - no UPI ID saved yet"}
                </p>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="home-field">
                  <span>Amount (INR)</span>
                  <input
                    type="number"
                    min="1"
                    inputMode="decimal"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="Enter amount"
                  />
                </label>
                <label className="home-field">
                  <span>{target.payeeName && target.payeeName !== "Payment" ? `Payee UPI ID (optional)` : "UPI ID (optional)"}</span>
                  <input
                    type="text"
                    value={vpaInput}
                    onChange={(e) => setVpaInput(e.target.value)}
                    placeholder="name@upi"
                    autoComplete="off"
                  />
                </label>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {vpaInput.trim() && (
                  <button
                    type="button"
                    className="home-filter-clear"
                    onClick={() => void copyVpa()}
                    style={{ padding: "8px 12px" }}
                  >
                    {copied ? "UPI ID copied" : "Copy UPI ID"}
                  </button>
                )}
                <button
                  type="button"
                  className="home-filter-clear"
                  onClick={() => void copyUpiLink()}
                  disabled={!valid}
                  style={{ padding: "8px 12px" }}
                >
                  Share / copy UPI link
                </button>
              </div>

              {target.payeeName && target.payeeName !== "Payment" && !vpaInput.trim() && (
                <p style={{ margin: 0, fontSize: 11, color: "#9a6a52", lineHeight: 1.45 }}>
                  {target.payeeName} hasn't saved a UPI ID yet. Enter it above if you know it, or pay them using their number in your UPI app and record it below.
                </p>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {UPI_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => launch(app)}
                    disabled={!valid}
                    style={{
                      padding: "13px 10px",
                      borderRadius: 12,
                      border: "none",
                      background: valid ? app.bg : "#d8d2cb",
                      color: valid ? app.color : "#ffffff",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: valid ? "pointer" : "default",
                      textAlign: "center",
                    }}
                  >
                    {app.name}
                  </button>
                ))}
              </div>

              <p style={{ margin: 0, fontSize: 11, color: "#8b7d72", lineHeight: 1.45 }}>
                {openedApp
                  ? `Opening ${openedApp}... if nothing happens, install ${openedApp} or try "Other UPI app".`
                  : "If an app doesn't open (common on iOS), copy the UPI ID and pay manually in your UPI app, then record it below."}
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button
                  type="button"
                  className="home-filter-clear"
                  onClick={() => {
                    onRecordPaid?.("upi", openedApp || undefined);
                    onClose();
                  }}
                  style={{ padding: "10px 12px" }}
                >
                  I've paid via UPI app (record)
                </button>
                <button
                  type="button"
                  className="home-filter-clear"
                  onClick={() => {
                    onRecordPaid?.("cash");
                    onClose();
                  }}
                  style={{ padding: "10px 12px" }}
                >
                  I paid cash (record)
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
