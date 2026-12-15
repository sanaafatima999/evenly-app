"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    // After a short splash moment, open the login page (replace so back doesn't loop)
    const timer = setTimeout(() => {
      router.replace("/signin");
    }, 2200);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main
      className="splash-screen"
      onClick={() => router.replace("/signin")}
      role="button"
      aria-label="Evenly — tap to continue to login"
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
