"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getFirebaseAuth } from "~/lib/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { getBrowserClient } from "~/lib/supabase/client";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    let done = false;
    const go = (path: string) => {
      if (done) return;
      done = true;
      router.replace(path);
    };

    const timer = setTimeout(async () => {
      try {
        const fb = getFirebaseAuth();
        if (fb) {
          const unsub = onAuthStateChanged(fb, (user) => {
            unsub();
            go(user ? "/home" : "/signin");
          });
          // fallback in case auth callback is slow
          setTimeout(() => go("/signin"), 2500);
          return;
        }
      } catch {}

      try {
        const supabase = getBrowserClient();
        const { data } = await supabase.auth.getSession();
        go(data.session ? "/home" : "/signin");
      } catch {
        go("/signin");
      }
    }, 900);

    return () => { done = true; clearTimeout(timer); };
  }, [router]);

  return (
    <main
      className="splash-screen"
      onClick={() => router.replace("/signin")}
      role="button"
      aria-label="Evenly - tap to continue"
    >
      <span className="wordmark splash-wordmark">evenly</span>
      <div className="splash-dots" aria-hidden="true">
        <span className="splash-dot" />
        <span className="splash-dot" />
        <span className="splash-dot" />
      </div>
    </main>
  );
}
