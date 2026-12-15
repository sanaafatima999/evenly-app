"use client";

import { useEffect } from "react";
import { initPwaListeners } from "~/lib/pwa";

export default function PwaProvider() {
  useEffect(() => {
    const cleanup = initPwaListeners();

    if (
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker registration is best-effort; ignore failures.
      });
    }

    return cleanup;
  }, []);

  return null;
}
