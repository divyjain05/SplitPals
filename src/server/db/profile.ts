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
