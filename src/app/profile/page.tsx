"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import ProfileShell from "~/components/profile/ProfileShell";

type Note = { tone: "ok" | "error" | "info"; text: string };

interface UserProfile {
  full_name?: string | null;
  phone?: string | null;
}

const MENU = [
  {
    href: "/profile/payment",
    label: "Payment method",
    hint: "UPI ID friends use to settle bills",
    icon: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="3" />
        <path d="M2.5 10h19" />
      </>
    ),
  },
  {
    href: "/profile/preferences",
    label: "Preferences",
    hint: "Language, reminders, theme",
    icon: (
      <>
        <path d="M4 6h10" />
        <path d="M18 6h2" />
        <circle cx="16" cy="6" r="2" />
        <path d="M4 12h4" />
        <path d="M12 12h8" />
        <circle cx="10" cy="12" r="2" />
        <path d="M4 18h12" />
        <path d="M20 18h0" />
        <circle cx="18" cy="18" r="2" />
      </>
    ),
  },
  {
    href: "/profile/security",
    label: "Security",
    hint: "Sign-in and account protection",
    icon: (
      <>
        <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  },
  {
    href: "/profile/about",
    label: "About",
    hint: "How Evenly settles shared expenses",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 8h.01" />
      </>
    ),
  },
  {
    href: "/profile/help",
    label: "Help & support",
    hint: "Reminders, settlements and help",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6v.1" />
        <path d="M12 17h.01" />
      </>
    ),
  },
];

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [backendReady, setBackendReady] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNote, setProfileNote] = useState<Note | null>(null);

  // Load the real profile when the backend is reachable; otherwise show any
  // values saved on this device so the form is still usable offline.
  useEffect(() => {
    let cancelled = false;

    const localTimer = setTimeout(() => {
      if (cancelled) return;
      const localName = localStorage.getItem("evenly-name") ?? "";
      const localPhone = localStorage.getItem("evenly-phone") ?? "";
      setName((current) => current || localName);
      setPhone((current) => current || localPhone);
    }, 0);

    fetch("/api/users", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) return null;
        return (payload?.data ?? null) as UserProfile | null;
      })
      .then((profile) => {
        if (cancelled || !profile) return;
        setBackendReady(true);
        setName(profile.full_name ?? "");
        setPhone(profile.phone ?? "");
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      clearTimeout(localTimer);
    };
  }, []);

  const displayName = name.trim();
  const initials = displayName ? initialsFromName(displayName) : "Y";

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setProfileNote({
        tone: "error",
        text: "Enter the name you want friends to see.",
      });
      return;
    }
    const digits = trimmedPhone.replace(/\D/g, "");
    if (trimmedPhone && (digits.length < 8 || digits.length > 15)) {
      setProfileNote({
        tone: "error",
        text: "Enter a valid phone number with 8–15 digits.",
      });
      return;
    }

    setSavingProfile(true);
    setProfileNote(null);

    let synced = false;
    try {
      if (backendReady) {
        const response = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: trimmedName,
            ...(trimmedPhone ? { phone: trimmedPhone } : {}),
          }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload?.error?.message ?? "Could not save your profile.",
          );
        }
        synced = true;
        const profile = (payload?.data ?? null) as UserProfile | null;
        if (profile) {
          setName(profile.full_name ?? trimmedName);
          setPhone(profile.phone ?? trimmedPhone);
        }
      }

      localStorage.setItem("evenly-name", trimmedName);
      localStorage.setItem("evenly-phone", trimmedPhone);
      localStorage.setItem("evenly-initials", initialsFromName(trimmedName));

      setProfileNote(
        synced
          ? { tone: "ok", text: "Personal info saved." }
          : {
              tone: "info",
              text: "Saved on this device only — your account backend isn't reachable right now.",
            },
      );
    } catch (err) {
      setProfileNote({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Could not save your profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <ProfileShell title="Profile" backHref="/home" backLabel="Back to home">
      {/* Personal info sits at the top of the page */}
      <section className="profile-card" aria-labelledby="profile-personal-title">
        <div className="profile-card-head">
          <span className="profile-avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="profile-card-heading">
            <h2 id="profile-personal-title" className="profile-card-title">
              Personal info
            </h2>
            <p className="profile-card-sub">
              {displayName || "Your name and phone number"}
            </p>
          </div>
        </div>

        <form
          className="profile-form"
          onSubmit={(event) => void handleSaveProfile(event)}
        >
          <label className="profile-field">
            <span className="profile-label">Name</span>
            <input
              className="profile-input"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setProfileNote(null);
              }}
              placeholder="Your full name"
              autoComplete="name"
            />
          </label>

          <label className="profile-field">
            <span className="profile-label">Phone</span>
            <input
              className="profile-input"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setProfileNote(null);
              }}
              placeholder="+91 98765 43210"
              autoComplete="tel"
            />
          </label>

          {profileNote && (
            <p
              className={`profile-note is-${profileNote.tone}`}
              role={profileNote.tone === "error" ? "alert" : "status"}
            >
              {profileNote.text}
            </p>
          )}

          <button
            type="submit"
            className="profile-save-btn"
            disabled={savingProfile}
          >
            {savingProfile ? "Saving…" : "Save personal info"}
          </button>
        </form>
      </section>

      {/* One row per settings area; each opens its own page */}
      <nav className="profile-menu" aria-label="Profile settings">
        {MENU.map((item) => (
          <Link key={item.href} href={item.href} className="profile-menu-row">
            <span className="profile-menu-icon" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {item.icon}
              </svg>
            </span>
            <span className="profile-menu-text">
              <span className="profile-menu-label">{item.label}</span>
              <span className="profile-menu-hint">{item.hint}</span>
            </span>
            <span className="profile-menu-chevron" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </span>
          </Link>
        ))}
      </nav>
    </ProfileShell>
  );
}
