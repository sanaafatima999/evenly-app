"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSyncMode } from "~/lib/sync-mode";

type LocalUser = { name?: string; email: string; phone?: string; password: string };

function getUsers(): LocalUser[] {
  try { return JSON.parse(localStorage.getItem("evenly-users") || "[]"); } catch { return []; }
}

function persistLocalSession(profile: { email: string; name?: string; phone?: string }) {
  const localPart = profile.email.trim().split("@")[0].replace(/[._-]/g, " ");
  const words = (profile.name || localPart).split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  // On-device splits/groups belong to whoever was last signed in on this
  // device. If a different account signs in, drop them so one person's
  // local data is never shown to (or uploaded for) another account.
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
  localStorage.setItem("evenly-initials", initials || "AK");
  localStorage.setItem("evenly-email", profile.email);
  localStorage.setItem("evenly-name", words[0] ?? "");
  if (profile.phone) localStorage.setItem("evenly-phone", profile.phone);
}

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setSubmitting(true);

      // 1. Try the cross-device sync account first (skipped in frontend-only mode).
      let serverMessage: string | null = null;
      if (await isSyncMode()) {
        try {
          const response = await fetch("/api/auth/signin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), password }),
          });
          const json = await response.json().catch(() => null);
          if (response.ok && json?.data?.user) {
            const profile = json.data.user as { email?: string; name?: string; phone?: string | null };
            persistLocalSession({ email: profile.email ?? email.trim(), name: profile.name, phone: profile.phone ?? undefined });
            router.replace("/onboarding");
            return;
          }
          if (response.status !== 503 && response.status !== 404) {
            serverMessage = json?.error?.message ?? "Invalid email or password.";
          }
        } catch {
          // Offline or no network — fall back to the on-device account below.
        }
      }

      // 2. Local-only mode / account created on this device before sync.
      const users = getUsers();
      const existing = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      let user = existing;
      if (existing && existing.password !== password) {
        setError(serverMessage ?? "Invalid password.");
        return;
      }
      if (!existing) {
        if (serverMessage) {
          // Sync backend is active, so unknown accounts must sign up first.
          setError(`${serverMessage} New to Evenly? Create an account.`);
          return;
        }
        // Local-only fallback: create a local account on first sign-in.
        user = { email: email.trim(), password, name: email.trim().split("@")[0] };
        localStorage.setItem("evenly-users", JSON.stringify([user, ...users]));
      }

      persistLocalSession({ email: user!.email, name: user!.name, phone: user!.phone });
      router.replace("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-screen">
      <div className="app-container">
        <div className="app-topbar">
          <span className="w-10" aria-hidden="true" />
          <span className="wordmark text-[22px]">evenly</span>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="pt-10">
          <h1 className="app-heading">
            Login<span className="text-[#C89F7A]">.</span>
          </h1>
          <p className="app-subtext">Welcome back. Pick up right where you left off.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <label className="field-label" htmlFor="signin-email">Email</label>
          <div className="field-shell">
            <input id="signin-email" className="field-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
          </div>

          <label className="field-label mt-5" htmlFor="signin-password">Password</label>
          <div className="field-shell">
            <input id="signin-password" className="field-input" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required />
            <button type="button" className="field-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error ? <p className="mt-4 text-[14px] text-red-600" role="alert">{error}</p> : null}

          <div className="mt-10">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </div>
        </form>

        <p className="auth-footer-note">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-[#0B1F5C] underline underline-offset-4">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
