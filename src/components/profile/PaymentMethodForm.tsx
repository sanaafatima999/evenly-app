"use client";

import { useEffect, useState, type FormEvent } from "react";

// Same shape the server enforces for UPI IDs.
const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,60}@[a-zA-Z]{2,30}$/;

type Note = { tone: "ok" | "error" | "info"; text: string };

interface UserProfile {
  upi_vpa?: string | null;
}

/** Real UPI ID editor backed by /api/users. */
export default function PaymentMethodForm() {
  const [upiVpa, setUpiVpa] = useState("");
  const [backendReady, setBackendReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/users", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) return null;
        return (payload?.data ?? null) as UserProfile | null;
      })
      .then((profile) => {
        if (cancelled || !profile) return;
        setBackendReady(true);
        setUpiVpa(profile.upi_vpa ?? "");
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const vpa = upiVpa.trim();

    if (!vpa || !VPA_PATTERN.test(vpa)) {
      setNote({
        tone: "error",
        text: "Enter a valid UPI ID, for example name@okhdfcbank.",
      });
      return;
    }
    if (!backendReady) {
      setNote({
        tone: "error",
        text: "Sign in with the account backend connected to save a UPI ID.",
      });
      return;
    }

    setSaving(true);
    setNote(null);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiVpa: vpa }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Could not save your UPI ID.");
      }
      const profile = (payload?.data ?? null) as UserProfile | null;
      if (profile?.upi_vpa) setUpiVpa(profile.upi_vpa);
      setNote({
        tone: "ok",
        text: "UPI ID saved. Friends can use it to settle shared bills with you.",
      });
    } catch (err) {
      setNote({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not save your UPI ID.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="profile-panel">
        <h2 className="profile-section-title">Your UPI ID</h2>
        <p className="profile-copy">
          Add the UPI ID friends should pay when settling a shared bill with
          you.
        </p>
        <form className="profile-form" onSubmit={(event) => void handleSave(event)}>
          <label className="profile-field">
            <span className="profile-label">UPI ID</span>
            <input
              className="profile-input"
              type="text"
              value={upiVpa}
              onChange={(event) => {
                setUpiVpa(event.target.value);
                setNote(null);
              }}
              placeholder={loading ? "Loading…" : "name@okhdfcbank"}
              disabled={loading}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          {note && (
            <p
              className={`profile-note is-${note.tone}`}
              role={note.tone === "error" ? "alert" : "status"}
            >
              {note.text}
            </p>
          )}
          <button type="submit" className="profile-save-btn" disabled={saving || loading}>
            {saving ? "Saving…" : "Save UPI ID"}
          </button>
        </form>
        <p className="profile-fineprint">
          Evenly builds UPI payment links but never marks a bill paid on its own
          — only a verified payment webhook confirms a settlement.
        </p>
      </div>
    </>
  );
}
