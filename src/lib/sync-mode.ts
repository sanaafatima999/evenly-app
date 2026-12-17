/**
 * Client helper: is a durable sync backend configured for this deployment?
 *
 * Production runs frontend-only (no database), so this resolves to false and
 * every feature stays in localStorage. When a sync backend is available (local
 * dev or a deployment with KV), it resolves to true.
 */
let cached: boolean | null = null;
let inflight: Promise<boolean> | null = null;

export async function isSyncMode(): Promise<boolean> {
  if (cached !== null) return cached;
  if (!inflight) {
    inflight = (async () => {
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        const payload = await response.json().catch(() => null);
        const sync = payload?.data?.mode === "sync";
        cached = sync;
        return sync;
      } catch {
        return false;
      } finally {
        inflight = null;
      }
    })();
  }
  return inflight;
}
