"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  PWA_INSTALLED_EVENT,
  clearDeferredPrompt,
  getDeferredPrompt,
  isIos,
  isStandalone,
} from "~/lib/pwa";

function subscribeDisplayMode(onStoreChange: () => void) {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener?.("change", onStoreChange);
  window.addEventListener(PWA_INSTALLED_EVENT, onStoreChange);
  return () => {
    mediaQuery.removeEventListener?.("change", onStoreChange);
    window.removeEventListener(PWA_INSTALLED_EVENT, onStoreChange);
  };
}

function subscribeNever() {
  return () => {};
}

export default function InstallAppButton() {
  const [modalOpen, setModalOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  // Client-only device capabilities; server snapshot keeps SSR markup stable.
  const standalone = useSyncExternalStore(
    subscribeDisplayMode,
    isStandalone,
    () => false,
  );
  const ios = useSyncExternalStore(subscribeNever, isIos, () => false);

  useEffect(() => {
    if (!modalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen]);

  async function handleInstallClick() {
    if (installing) return;

    const promptEvent = getDeferredPrompt();

    if (!promptEvent) {
      setModalOpen(true);
      return;
    }

    try {
      setInstalling(true);
      await promptEvent.prompt();
      await promptEvent.userChoice;
      clearDeferredPrompt();
    } catch {
      clearDeferredPrompt();
      setModalOpen(true);
    } finally {
      setInstalling(false);
    }
  }

  if (standalone) return null;

  return (
    <>
      <button
        type="button"
        className="ob-install-btn"
        onClick={handleInstallClick}
        aria-haspopup="dialog"
        aria-label="Install Evenly app"
      >
        <DownloadIcon />
        <span>{installing ? "Installing…" : "Install App"}</span>
      </button>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="ob-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setModalOpen(false);
            }}
          >
            <motion.div
              className="ob-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-modal-title"
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
            >
              <button
                type="button"
                className="ob-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close install instructions"
              >
                <CloseIcon />
              </button>

              <div className="ob-modal-icon">
                {ios ? <ShareIcon size={26} /> : <DownloadIcon size={26} />}
              </div>

              <h2 id="install-modal-title" className="ob-modal-title">
                {ios ? "Install Evenly on your iPhone" : "Install Evenly"}
              </h2>

              {ios ? (
                <>
                  <p className="ob-modal-text">
                    Evenly works like a real app, right from your Home Screen.
                  </p>
                  <ol className="ob-steps">
                    <li>
                      <span className="ob-step-num">1</span>
                      <span>
                        Tap the <strong>Share</strong> button{" "}
                        <span className="ob-inline-icon">
                          <ShareIcon size={16} />
                        </span>{" "}
                        in Safari&apos;s toolbar.
                      </span>
                    </li>
                    <li>
                      <span className="ob-step-num">2</span>
                      <span>
                        Scroll down and tap{" "}
                        <strong>Add to Home Screen</strong>.
                      </span>
                    </li>
                    <li>
                      <span className="ob-step-num">3</span>
                      <span>
                        Tap <strong>Add</strong> — Evenly will appear on your
                        Home Screen.
                      </span>
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="ob-modal-text">
                    Install the app for a full-screen, app-like experience.
                  </p>
                  <ol className="ob-steps">
                    <li>
                      <span className="ob-step-num">1</span>
                      <span>
                        Open your browser menu from the top-right corner.
                      </span>
                    </li>
                    <li>
                      <span className="ob-step-num">2</span>
                      <span>
                        Choose <strong>Install app</strong> or{" "}
                        <strong>Add to Home screen</strong>.
                      </span>
                    </li>
                    <li>
                      <span className="ob-step-num">3</span>
                      <span>
                        Confirm to add Evenly to your device.
                      </span>
                    </li>
                  </ol>
                </>
              )}

              <button
                type="button"
                className="ob-modal-primary"
                onClick={() => setModalOpen(false)}
              >
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function DownloadIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

function ShareIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m8 7 4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
