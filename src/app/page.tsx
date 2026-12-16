"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem("evenly-session");
        const session = raw ? JSON.parse(raw) : null;
        router.replace(session?.email ? "/home" : "/signin");
      } catch {
        router.replace("/signin");
      }
    }, 900);
    return () => clearTimeout(timer);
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
