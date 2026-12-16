"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getBrowserClient } from "~/lib/supabase/client";
import { getFirebaseAuth, isFirebaseConfigured } from "~/lib/firebase/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setSubmitting(true);

      if (isFirebaseConfigured()) {
        const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        const firebaseUser = cred.user;
        const localPart = (firebaseUser.email || email.trim()).split("@")[0].replace(/[._-]/g, " ");
        const words = (firebaseUser.displayName || localPart).split(/\s+/).filter(Boolean);
        const initials = words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
        if (typeof window !== "undefined") {
          localStorage.setItem("evenly-initials", initials || "AK");
          localStorage.setItem("evenly-email", firebaseUser.email || email.trim());
          localStorage.setItem("evenly-name", words[0] ?? "");
          localStorage.setItem("evenly-auth-provider", "firebase");
        }
        try {
          const idToken = await firebaseUser.getIdToken();
          await fetch("/api/auth/firebase-sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken, fullName: firebaseUser.displayName || words.join(" ") || undefined, phone: typeof window !== "undefined" ? (localStorage.getItem("evenly-phone") || undefined) : undefined }),
          });
        } catch {
          // non-blocking: auth succeeded; DB sync can be retried later
        }
        setSuccess("You're signed in.");
        router.push("/onboarding");
        return;
      }

      const supabase = getBrowserClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword(
        { email: email.trim(), password },
      );

      if (authError) {
        setError(authError.message);
        setSubmitting(false);
        return;
      }

      const metaName =
        (data.user?.user_metadata?.full_name as string | undefined) ?? "";
      const localPart = email.trim().split("@")[0].replace(/[._-]/g, " ");
      const words = (metaName || localPart).split(/\s+/).filter(Boolean);
      const initials = words
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("");

      if (typeof window !== "undefined") {
        localStorage.setItem("evenly-initials", initials || "AK");
        localStorage.setItem("evenly-email", email.trim());
        localStorage.setItem("evenly-name", words[0] ?? "");
        localStorage.setItem("evenly-auth-provider", "supabase");
      }

      setSuccess("You're signed in.");
      router.push("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-ambient" aria-hidden="true">
        <span className="auth-orb auth-orb--one" />
        <span className="auth-orb auth-orb--two" />
      </div>

      <div className="auth-inner">
        <header className="auth-header">
          <span className="wordmark auth-brand">evenly</span>
        </header>

        <main className="auth-body">
          <h1 className="auth-title">Sign in</h1>
          <p className="auth-subtitle">Welcome back. Pick up right where you left off.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span className="auth-label">Email</span>
              <input
                className="auth-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label className="auth-field">
              <span className="auth-label">Password</span>
              <div className="auth-password">
                <input
                  className="auth-input"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            {error ? <p className="auth-note auth-note--error" role="alert">{error}</p> : null}
            {success ? <p className="auth-note auth-note--success" role="status">{success}</p> : null}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="auth-alt">
            Don&apos;t have an account?{" "}
            <Link className="auth-alt-link" href="/signup">Sign up</Link>
          </p>
        </main>
      </div>
    </div>
  );
}
