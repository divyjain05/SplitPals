import "server-only";
import { createClient } from "@supabase/supabase-js";
import { fetchWithRetry } from "@/lib/fetch-retry";

// Service-role client — BYPASSES Row Level Security. Server-only (never import
// into a client component). Use ONLY for narrow, trusted lookups that RLS can't
// express, e.g. matching a contact's email to an existing account across owners.
// Do the actual writes with the user's own client so RLS still guards them.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: fetchWithRetry() },
    },
  );
}
