"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getBrowserClient } from "~/lib/supabase/client";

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
      const supabase = getBrowserClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword(
        { email: email.trim(), password },
      );

      if (authError) {
        setError(authError.message);
        setSubmitting(false);
        return;
      }

      // Prefer the stored profile name; fall back to the email local part.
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
      }

      setSuccess("You're signed in.");
      router.push("/onboarding");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="app-screen">
      <div className="app-container">
        {/* Top bar: back to splash + small wordmark */}
        <div className="app-topbar">
          <Link href="/" className="back-button" aria-label="Back to splash">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <span className="wordmark text-[22px]">evenly</span>
          <span className="w-10" aria-hidden="true" />
        </div>

        {/* Heading */}
        <div className="pt-8">
          <h1 className="app-heading">
            Welcome back
            <span style={{ color: "#178a6c" }}>.</span>
          </h1>
          <p className="app-subtext">
            Sign in to see your groups, shared expenses, and who owes whom.
          </p>
        </div>

        {/* Login form */}
        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <div>
            <label htmlFor="email" className="form-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="app-field">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="form-label !mb-0">
                Password
              </label>
              <button
                type="button"
                className="app-link text-[13px]"
                style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                Forgot password?
              </button>
            </div>
            <div className="password-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field password-input"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="password-toggle"
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C5 20 1 12 1 12a21.8 21.8 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <path d="M1 1l22 22" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl px-4 py-3 text-sm"
              style={{ background: "#fdecec", color: "#b42318" }}
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="mt-4 rounded-xl px-4 py-3 text-sm"
              style={{ background: "#e6f5f0", color: "#0f6b52" }}
            >
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full"
            style={{ opacity: submitting ? 0.7 : 1, marginTop: "48px" }}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="app-divider">or</div>

        <Link href="/signup" className="btn-secondary w-full">
          Create a new account
        </Link>

        <p className="mt-6 text-center text-sm text-[#5b726b]">
          New to Evenly?{" "}
          <Link href="/signup" className="app-link">
            Sign up free
          </Link>
        </p>

        {/* Footer */}
        <div className="mt-auto pb-8 pt-10 text-center text-xs text-[#8aa39c]">
          Shared expenses, settled fairly.
        </div>
      </div>
    </div>
  );
}
