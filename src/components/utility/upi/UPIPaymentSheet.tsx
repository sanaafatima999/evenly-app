"use client";

import { useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  billerName: string;
  billerId: string;
  amount: number;
  onSuccess?: () => void;
};

function buildUpiLink(pa: string, pn: string, am: number) {
  const params = new URLSearchParams({ pa, pn, am: am.toFixed(2), cu: "INR" });
  return `upi://pay?${params.toString()}`;
}

export default function UPIPaymentSheet({ open, onClose, billerName, billerId, amount, onSuccess }: Props) {
  const [note, setNote] = useState("");
  if (!open) return null;
  const vpa = "replace-with-payee@upi"; // real payee VPA should come from selected contact/biller
  const upiLink = buildUpiLink(vpa, billerName || "Payee", amount);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(11,20,68,0.35)", zIndex: 80, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "min(560px, 96vw)", background: "#fff", borderRadius: "24px 24px 0 0", padding: "20px 20px 28px", boxShadow: "0 -10px 40px rgba(11,20,68,0.18)" }}>
        <div style={{ width: 40, height: 4, borderRadius: 999, background: "#d9d4cf", margin: "0 auto 14px" }} />
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0b1444", fontFamily: "Playfair Display, Georgia, serif" }}>Pay with your UPI app</h3>
        <p style={{ margin: "8px 0 16px", fontSize: 14, color: "#6f5a4b", lineHeight: 1.5 }}>
          Evenly doesn&apos;t hold or move money. Open your UPI app to pay, then come back after payment.
        </p>
        <div style={{ background: "#fbf5ef", borderRadius: 14, padding: 14, fontSize: 14, color: "#3b2a1f" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>To</span><strong>{billerName}</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Bill/ID</span><span>{billerId || "—"}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>Amount</span><strong>₹{amount.toLocaleString("en-IN")}</strong></div>
        </div>
        <a href={upiLink} style={{ marginTop: 18, display: "block", textAlign: "center", padding: "14px 14px", borderRadius: 12, background: "#0b1444", color: "#fff", fontSize: 14, fontWeight: 700, textDecoration: "none" }}>
          Open in UPI app
        </a>
        <label style={{ display: "block", marginTop: 14 }}>
          <span style={{ display: "block", fontSize: 12, color: "#6f5a4b", marginBottom: 6 }}>UPI reference note (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. UTR / note" style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid rgba(28,43,74,0.16)", fontSize: 14, boxSizing: "border-box" }} />
        </label>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.16)", background: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>Close</button>
          <button type="button" onClick={() => { onSuccess?.(); onClose(); }} style={{ flex: 1, padding: "12px 14px", borderRadius: 12, border: "none", background: "#e9dfd2", color: "#3b2a1f", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>I paid in UPI app</button>
        </div>
        <p style={{ marginTop: 12, fontSize: 11, color: "#8b7d72", lineHeight: 1.4 }}>No PIN, QR, or payment is collected inside Evenly.</p>
      </div>
    </div>
  );
}
