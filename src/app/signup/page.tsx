"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { getBrowserClient } from "~/lib/supabase/client";
import { getFirebaseAuth, isFirebaseConfigured } from "~/lib/firebase/client";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    try {
      setSubmitting(true);

      if (isFirebaseConfigured()) {
        const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        if (typeof window !== "undefined") {
          localStorage.setItem("evenly-phone", phone.trim());
          const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
          localStorage.setItem("evenly-name", name.trim());
          localStorage.setItem("evenly-email", email.trim());
          localStorage.setItem("evenly-initials", initials || "AK");
          localStorage.setItem("evenly-auth-provider", "firebase");
        }
        try {
          const idToken = await cred.user.getIdToken();
          await fetch("/api/auth/firebase-sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken, fullName: name.trim(), phone: phone.trim() }),
          });
        } catch {
          // non-blocking: auth succeeded; DB sync can be retried later
        }
        setSuccess("Account created successfully.");
        router.push("/otp-verification");
        return;
      }

      const supabase = getBrowserClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
          data: {
            full_name: name.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (authError) {
        setError(authError.message);
        setSubmitting(false);
        return;
      }

      if (data.session) {
        // Store phone number in localStorage
        if (typeof window !== "undefined") {
          localStorage.setItem("evenly-phone", phone.trim());
          const initials = name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? "")
            .join("");
          localStorage.setItem("evenly-name", name.trim());
          localStorage.setItem("evenly-email", email.trim());
          localStorage.setItem("evenly-initials", initials || "AK");
          localStorage.setItem("evenly-auth-provider", "supabase");
        }
        setSuccess("Account created successfully.");
        router.push("/otp-verification");
      } else {
        setSuccess(
          "Account created. Check your email to confirm, then sign in.",
        );
        setSubmitting(false);
      }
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
        <div className="app-topbar">
          <Link href="/signin" className="back-button" aria-label="Back to sign in">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <span className="wordmark text-[22px]">evenly</span>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="pt-8">
          <h1 className="app-heading">
            Create your account
            <span style={{ color: "#178a6c" }}>.</span>
          </h1>
          <p className="app-subtext">
            Start tracking shared expenses and keep every balance fair.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <div>
            <label htmlFor="name" className="form-label">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g., Ayesha Khan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              required
            />
          </div>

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

          <div>
            <label htmlFor="phone" className="form-label">
              Phone Number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="off"
              placeholder="+1 555 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              required
            />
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
            {submitting ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <div className="app-divider">or</div>

        <Link href="/signin" className="btn-secondary w-full">
          Create a new account
        </Link>

        <p className="mt-6 text-center text-sm text-[#5b726b]">
          New to Evenly?{" "} <a href="/signin" className="app-link">Sign in</a>
        </p>

        {/* Footer */}
        <div className="mt-auto pb-8 pt-10 text-center text-xs text-[#8aa39c]">
          Shared expenses, settled fairly.
        </div>
      </div>
    </div>
  );
}