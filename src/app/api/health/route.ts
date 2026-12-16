import { NextResponse } from "next/server";
import {
  isPaymentsConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "~/lib/supabase/config";

// GET /api/health — non-sensitive backend readiness report
export async function GET() {
  const payments = isPaymentsConfigured();
  return NextResponse.json({
    data: {
      auth: isSupabaseConfigured(),
      database: isSupabaseAdminConfigured(),
      contacts: Boolean(process.env.CONTACT_HASH_SECRET),
      payments,
      mode: payments ? "live" : "ledger-only",
      time: new Date().toISOString(),
    },
  });
}
