import { createClient } from "@/lib/supabase/server";
import type { Group } from "@/types/db";

// Groups the current user belongs to. RLS (is_group_member) already limits
// visibility, so no extra filter is needed here.
export async function listGroups(): Promise<Group[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("groups")
    .select("id, name, admin_id, members_can_edit, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Group[];
}
