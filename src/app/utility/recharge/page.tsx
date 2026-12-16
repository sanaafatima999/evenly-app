"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import UPIPaymentSheet from "~/components/utility/upi/UPIPaymentSheet";

type Plan = { id: string; price: number; data: string; validity: string; voice: string; sms: string; perks?: string; category: string };

const OPERATORS = ["Jio", "Airtel", "Vi", "BSNL"];
const CIRCLES = ["Telangana & AP", "Karnataka", "Maharashtra", "Delhi NCR", "Tamil Nadu"];
const CATEGORIES = ["Popular", "Unlimited 5G", "Data Add-on", "Entertainment (OTT)", "Annual Plans"];

const PLANS: Plan[] = [
  { id: "p1", price: 299, data: "1.5GB/day", validity: "28 days", voice: "Unlimited", sms: "100/day", perks: "JioTV, JioCinema", category: "Popular" },
  { id: "p2", price: 349, data: "2GB/day", validity: "28 days", voice: "Unlimited", sms: "100/day", perks: "Weekend data rollover", category: "Popular" },
  { id: "p3", price: 719, data: "2GB/day", validity: "84 days", voice: "Unlimited", sms: "100/day", perks: "5G unlimited", category: "Unlimited 5G" },
  { id: "p4", price: 999, data: "2.5GB/day", validity: "84 days", voice: "Unlimited", sms: "100/day", perks: "OTT bundle", category: "Unlimited 5G" },
  { id: "p5", price: 19, data: "1GB", validity: "1 day", voice: "NA", sms: "NA", category: "Data Add-on" },
  { id: "p6", price: 148, data: "12GB", validity: "Active plan", voice: "NA", sms: "NA", category: "Data Add-on" },
  { id: "p7", price: 448, data: "2GB/day", validity: "28 days", voice: "Unlimited", sms: "100/day", perks: "Disney+ Hotstar Mobile", category: "Entertainment (OTT)" },
  { id: "p8", price: 2999, data: "2.5GB/day", validity: "365 days", voice: "Unlimited", sms: "100/day", perks: "Prime/OTT offers", category: "Annual Plans" },
];

export default function RechargePage() {
  const [mobile, setMobile] = useState("");
  const [operator, setOperator] = useState("Jio");
  const [circle, setCircle] = useState("Telangana & AP");
  const [category, setCategory] = useState("Popular");
  const [keypad, setKeypad] = useState(false);
  const [selected, setSelected] = useState<Plan | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => PLANS.filter((p) => p.category === category), [category]);

  const selectPlan = (plan: Plan) => {
    setError(null);
    if (!/^\d{10}$/.test(mobile)) { setError("Enter a valid 10-digit mobile number."); return; }
    setSelected(plan);
    setPayOpen(true);
  };

  return (
    <div className="home-screen">
      <div className="home-ambient" aria-hidden="true"><span className="home-orb home-orb--one" /><span className="home-orb home-orb--two" /></div>
      <div className="profile-inner" style={{ paddingBottom: 40 }}>
        <header className="profile-topbar">
          <Link href="/home" className="profile-back" aria-label="Go back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <h1 className="profile-topbar-title" style={{ fontSize: 20 }}>Mobile Recharge</h1>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#0b1444", background: "rgba(11,20,68,0.06)", padding: "6px 10px", borderRadius: 999 }}>My Recharges</span>
        </header>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="Enter mobile number or search contact"
            inputMode={keypad ? "numeric" : "tel"} maxLength={10}
            style={{ flex: 1, padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(28,43,74,0.14)", background: "#fff", fontSize: 14, color: "#0b1444" }} />
          <button type="button" onClick={() => setKeypad((k) => !k)} aria-label="Toggle numeric keypad"
            style={{ padding: "0 14px", borderRadius: 14, border: "1px solid rgba(28,43,74,0.14)", background: keypad ? "#0b1444" : "#fff", color: keypad ? "#fff" : "#0b1444", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>123</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
          <label style={{ display: "block" }}>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6f5a4b", marginBottom: 6 }}>Operator</span>
            <select value={operator} onChange={(e) => setOperator(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.14)", background: "#fff", fontSize: 14, color: "#0b1444" }}>
              {OPERATORS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label style={{ display: "block" }}>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6f5a4b", marginBottom: 6 }}>Circle</span>
            <select value={circle} onChange={(e) => setCircle(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.14)", background: "#fff", fontSize: 14, color: "#0b1444" }}>
              {CIRCLES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <p style={{ fontSize: 12, fontWeight: 700, color: "#8b7d72", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Suggested for you</p>
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 8, marginBottom: 18 }}>
          {PLANS.slice(0, 3).map((p) => (
            <button key={p.id} type="button" onClick={() => selectPlan(p)} style={{ minWidth: 170, textAlign: "left", padding: "14px", borderRadius: 16, border: "1px solid rgba(28,43,74,0.1)", background: "#fff", cursor: "pointer" }}>
              <span style={{ display: "block", fontSize: 18, fontWeight: 800, color: "#0b1444" }}>₹{p.price}</span>
              <span style={{ display: "block", fontSize: 12, color: "#6f5a4b", marginTop: 4 }}>{p.data} · {p.validity}</span>
              <span style={{ display: "block", fontSize: 12, color: "#8b7d72", marginTop: 2 }}>{operator}</span>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8, marginBottom: 14 }}>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)}
              style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid rgba(28,43,74,0.14)", background: category === c ? "#0b1444" : "#fff", color: category === c ? "#fff" : "#0b1444", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer" }}>
              {c}
            </button>
          ))}
        </div>

        {error && <p role="alert" style={{ color: "#b42318", fontSize: 13, marginBottom: 10 }}>{error}</p>}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((p) => (
            <div key={p.id} style={{ background: "#fff", border: "1px solid rgba(28,43,74,0.1)", borderRadius: 16, padding: 14, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <div>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0b1444" }}>₹{p.price} <span style={{ fontSize: 12, fontWeight: 600, color: "#7a6a60" }}>· {p.validity}</span></p>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#5f5249" }}>{p.data} · {p.voice} calls · {p.sms} SMS</p>
                {p.perks && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8b7d72" }}>{p.perks}</p>}
              </div>
              <button type="button" onClick={() => selectPlan(p)} style={{ padding: "10px 16px", borderRadius: 12, border: "none", background: "#0b1444", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>Select</button>
            </div>
          ))}
        </div>
      </div>

      <UPIPaymentSheet open={payOpen} onClose={() => setPayOpen(false)} billerName={`${operator} Prepaid`} billerId={mobile ? `+91 ${mobile}` : "—"} amount={selected?.price ?? 0} onSuccess={() => setPayOpen(false)} />
    </div>
  );
}
