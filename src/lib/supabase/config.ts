/**
 * Central access to Supabase configuration.
 *
 * Nothing here throws at import time — clients are created lazily so the app
 * still builds and boots when env vars are absent (e.g. first deploy). Routes
 * that actually need the backend return a clear 503 instead of crashing.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

export function isPaymentsConfigured(): boolean {
  return Boolean(
    process.env.UPI_PROVIDER &&
      process.env.UPI_PROVIDER_KEY_ID &&
      process.env.UPI_PROVIDER_KEY_SECRET,
  );
}
