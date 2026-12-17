"use client";

import { useEffect, useState, type FormEvent } from "react";

// Same shape the server enforces for UPI IDs.
const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,60}@[a-zA-Z]{2,30}$/;

type Note = { tone: "ok" | "error" | "info"; text: string };

interface UserProfile {
  upi_vpa?: string | null;
}

/** UPI ID editor. Saves locally and syncs to backend when available. */
export default function PaymentMethodForm() {
  const [upiVpa, setUpiVpa] = useState("");
  const [backendReady, setBackendReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    let cancelled = false;
    const localUpi = localStorage.getItem("evenly-upi") ?? "";
    if (localUpi) setUpiVpa(localUpi);

    fetch("/api/users", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) return null;
        return (payload?.data ?? null) as UserProfile | null;
      })
      .then((profile) => {
        if (cancelled || !profile) return;
        setBackendReady(true);
        if (profile.upi_vpa) {
          setUpiVpa(profile.upi_vpa);
          localStorage.setItem("evenly-upi", profile.upi_vpa);
        }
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

    setSaving(true);
    setNote(null);
    try {
      localStorage.setItem("evenly-upi", vpa);

      let synced = false;
      if (backendReady) {
        const response = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ upiVpa: vpa }),
        });
        const payload = await response.json().catch(() => null);
        if (response.ok) {
          const profile = (payload?.data ?? null) as UserProfile | null;
          if (profile?.upi_vpa) {
            setUpiVpa(profile.upi_vpa);
            localStorage.setItem("evenly-upi", profile.upi_vpa);
          }
          synced = true;
        }
      } else {
        // Try once in case backend is reachable but profile wasn't loaded.
        try {
          const response = await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ upiVpa: vpa }),
          });
          if (response.ok) synced = true;
        } catch {
          // local-only is fine
        }
      }

      setNote({
        tone: "ok",
        text: synced
          ? "UPI ID saved. Friends can use it to settle shared bills with you."
          : "UPI ID saved on this device.",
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
          Your friends see this UPI ID on splits you paid so they can pay you.
          Evenly never moves money or marks a bill paid on its own — you record
          a settlement after paying in your UPI app or with cash.
        </p>
      </div>
    </>
  );
}
