"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "~/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your account...");

  useEffect(() => {
    const run = async () => {
      try {
        const supabase = getBrowserClient();
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          // Handles implicit/hash token flows if present.
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (!data.session) {
            // Give Supabase client a moment to parse URL hash tokens.
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setMessage("Account confirmed. Redirecting...");
          router.replace("/onboarding");
          return;
        }

        setMessage("Could not confirm account. Please sign in.");
        setTimeout(() => router.replace("/signin"), 1200);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not confirm account.";
        setMessage(msg);
        setTimeout(() => router.replace("/signin"), 1800);
      }
    };

    void run();
  }, [router]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#F7F1EA", color: "#1a1208", padding: 24 }}>
      <p style={{ fontSize: 16, fontWeight: 600 }}>{message}</p>
    </main>
  );
}
