export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

export const PWA_PROMPT_EVENT = "evenly:pwa-prompt";
export const PWA_INSTALLED_EVENT = "evenly:pwa-installed";

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export function getDeferredPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export function clearDeferredPrompt(): void {
  deferredPrompt = null;
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}

export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const userAgent = navigator.userAgent || "";
  const isApplePhoneOrTablet = /iPad|iPhone|iPod/.test(userAgent);
  const isIPadOs =
    /Macintosh/.test(userAgent) && (navigator.maxTouchPoints ?? 0) > 1;
  return isApplePhoneOrTablet || isIPadOs;
}

/**
 * Captures the browser's install prompt early (before the onboarding header
 * mounts) so the Install App button can trigger it later.
 */
export function initPwaListeners(): () => void {
  if (typeof window === "undefined") return () => {};

  const handleBeforeInstallPrompt = (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event(PWA_PROMPT_EVENT));
  };

  const handleAppInstalled = () => {
    deferredPrompt = null;
    window.dispatchEvent(new Event(PWA_INSTALLED_EVENT));
  };

  window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  window.addEventListener("appinstalled", handleAppInstalled);

  return () => {
    window.removeEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt,
    );
    window.removeEventListener("appinstalled", handleAppInstalled);
  };
}
