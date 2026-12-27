import { createClient } from "@/lib/supabase/server";
import type { Contact } from "@/types/db";

// The current user's People directory. RLS also restricts to the owner;
// the explicit owner filter keeps shared-via-group contacts out of the directory.
export async function listContacts(): Promise<Contact[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("contacts")
    .select("id, owner_id, name, email, linked_profile_id, created_at")
    .eq("owner_id", user.id)
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as Contact[];
}
