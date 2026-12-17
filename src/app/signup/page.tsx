"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSyncMode } from "~/lib/sync-mode";

type LocalUser = { name?: string; email: string; phone?: string; password: string };
function getUsers(): LocalUser[] { try { return JSON.parse(localStorage.getItem("evenly-users") || "[]"); } catch { return []; } }

function persistLocalSession(profile: { email: string; name?: string; phone?: string }) {
  const words = (profile.name || profile.email.split("@")[0]).split(/\s+/).filter(Boolean);
  // Drop any previous account's on-device splits/groups before this account
  // uses the device, so local data is never shown to or uploaded for someone else.
  try {
    const owner = localStorage.getItem("evenly-local-owner");
    if (owner && owner.toLowerCase() !== profile.email.trim().toLowerCase()) {
      localStorage.removeItem("evenly-splits");
      localStorage.removeItem("evenly-groups");
      localStorage.removeItem("evenly-notifications");
      localStorage.removeItem("evenly-contacts");
      localStorage.removeItem("evenly-contacts-permission");
    }
    localStorage.setItem("evenly-local-owner", profile.email.trim());
  } catch {}
  localStorage.setItem("evenly-session", JSON.stringify({ email: profile.email, name: profile.name || "", phone: profile.phone || "" }));
  localStorage.setItem("evenly-initials", words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "AK");
  localStorage.setItem("evenly-email", profile.email);
  localStorage.setItem("evenly-name", words[0] ?? "");
  localStorage.setItem("evenly-phone", profile.phone || "");
}

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Please enter a valid email address."); return; }
    if (!/^[0-9+\s-]{8,15}$/.test(phone.trim())) { setError("Please enter a valid phone number."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters long."); return; }
    if (!agree) { setError("Please agree to the Terms and Privacy Policy to continue."); return; }

    try {
      setSubmitting(true);

      // 1. Try the cross-device sync backend first (skipped in frontend-only mode).
      if (await isSyncMode()) {
        try {
          const response = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: phone.trim(), password }),
          });
          const json = await response.json().catch(() => null);
          if (response.ok && json?.data?.user) {
            const profile = json.data.user as { email?: string; name?: string; phone?: string | null };
            persistLocalSession({ email: profile.email ?? email.trim(), name: profile.name ?? name.trim(), phone: profile.phone ?? phone.trim() });
            router.replace("/onboarding");
            return;
          }
          if (response.status !== 503 && response.status !== 404) {
            setError(json?.error?.message ?? "Could not create account.");
            return;
          }
        } catch {
          // Offline — fall through to the local-only account below.
        }
      }

      // 2. Local-only fallback.
      const users = getUsers();
      if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
        setError("An account with this email already exists.");
        return;
      }
      const user: LocalUser = { name: name.trim(), email: email.trim(), phone: phone.trim(), password };
      localStorage.setItem("evenly-users", JSON.stringify([user, ...users]));
      persistLocalSession({ email: user.email, name: user.name, phone: user.phone });
      router.replace("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-screen">
      <div className="app-container">
        <div className="app-topbar">
          <Link href="/signin" className="back-button" aria-label="Back to sign in">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
          <span className="wordmark text-[22px]">evenly</span>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="pt-8">
          <h1 className="app-heading">Create your account<span className="text-[#C89F7A]">.</span></h1>
          <p className="app-subtext">Split expenses with friends, the easy way.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <label className="field-label" htmlFor="signup-name">Full name</label>
          <div className="field-shell">
            <input id="signup-name" className="field-input" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" required />
          </div>

          <label className="field-label mt-5" htmlFor="signup-email">Email</label>
          <div className="field-shell">
            <input id="signup-email" className="field-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
          </div>

          <label className="field-label mt-5" htmlFor="signup-phone">Phone number</label>
          <div className="field-shell">
            <input id="signup-phone" className="field-input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" required />
          </div>

          <label className="field-label mt-5" htmlFor="signup-password">Password</label>
          <div className="field-shell">
            <input id="signup-password" className="field-input" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password" required />
            <button type="button" className="field-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <label className="mt-5 flex items-start gap-3 text-[13px] text-[#5b726b]">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
            <span>I agree to the Terms and Privacy Policy.</span>
          </label>

          {error ? <p className="mt-4 text-[14px] text-red-600" role="alert">{error}</p> : null}

          <div className="mt-8">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </div>
        </form>

        <p className="auth-footer-note">
          Already have an account?{" "}
          <Link href="/signin" className="font-semibold text-[#0B1F5C] underline underline-offset-4">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
