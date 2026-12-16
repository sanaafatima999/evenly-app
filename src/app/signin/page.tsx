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
        } catch {}
        setSuccess("You're signed in.");
        router.push("/home");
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
      router.push("/home");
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
            Sign in<span className="text-[#C89F7A]">.</span>
          </h1>
          <p className="app-subtext">Welcome back. Pick up right where you left off.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <label className="field-label" htmlFor="signin-email">Email</label>
          <div className="field-shell">
            <input
              id="signin-email"
              className="field-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <label className="field-label mt-5" htmlFor="signin-password">Password</label>
          <div className="field-shell">
            <input
              id="signin-password"
              className="field-input"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="field-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error ? <p className="mt-4 text-[14px] text-red-600" role="alert">{error}</p> : null}
          {success ? <p className="mt-4 text-[14px] text-green-700" role="status">{success}</p> : null}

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
