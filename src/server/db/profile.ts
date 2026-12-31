import { createClient } from "@/lib/supabase/server";

// The signed-in user's currency code (default INR). ponytail: its own small
// query; fold into a page's existing fetch only if the extra round-trip shows up.
export async function getUserCurrency(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "INR";
  const { data } = await supabase
    .from("profiles")
    .select("currency")
    .eq("id", user.id)
    .maybeSingle();
  return (data as { currency?: string } | null)?.currency ?? "INR";
}

// Currency + time zone together, for pages that render dates. Defaults: INR and
// Asia/Kolkata (India), matching the Settings defaults.
export async function getUserPrefs(): Promise<{ currency: string; timezone: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { currency: "INR", timezone: "Asia/Kolkata" };
  const { data } = await supabase
    .from("profiles")
    .select("currency, timezone")
    .eq("id", user.id)
    .maybeSingle();
  const row = data as { currency?: string; timezone?: string | null } | null;
  return { currency: row?.currency ?? "INR", timezone: row?.timezone || "Asia/Kolkata" };
}
