import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Never statically cached — each run must actually reach Supabase.
export const dynamic = "force-dynamic";

// Liveness + keep-alive endpoint (flow.md step 19). The daily cron pings this,
// and the DB round-trip below is what keeps the free-tier Supabase project from
// pausing after inactivity — a Vercel-only ping wouldn't. The query runs as anon
// (no cookies on a cron request); RLS yields an empty result, not an error, so
// the request still counts as activity. Returns 200 regardless; `db` reports
// whether the round-trip succeeded.
export async function GET() {
  let db = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("groups").select("id", { head: true, count: "exact" });
    db = !error;
  } catch {
    db = false;
  }
  return NextResponse.json({ status: "ok", db, ts: new Date().toISOString() });
}
