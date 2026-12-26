import { NextResponse } from "next/server";

// Liveness + keep-alive endpoint (flow.md step 19). A scheduled cron pings this
// so the free-tier Supabase project never pauses after inactivity.
export function GET() {
  return NextResponse.json({ status: "ok", ts: new Date().toISOString() });
}
