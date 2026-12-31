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

export type GroupMemberView = {
  id: string;
  role: "admin" | "member";
  can_edit: boolean;
  contact: {
    id: string;
    name: string;
    email: string | null;
    linked_profile_id: string | null;
  };
};

// Postgres numeric comes back as a string over the wire; coerce with Number().
export type ExpenseView = {
  id: string;
  description: string;
  amount: string | number;
  category: string;
  created_at: string;
  paid_by_member_id: string;
  expense_splits: { member_id: string; share_amount: string | number }[];
};

// One group plus its members (with the contact behind each). Returns null when
// the group doesn't exist or RLS hides it (not a member) — the page 404s then.
export async function getGroupDetail(
  groupId: string,
): Promise<{ group: Group; members: GroupMemberView[]; expenses: ExpenseView[] } | null> {
  const supabase = await createClient();

  const { data: group, error } = await supabase
    .from("groups")
    .select("id, name, admin_id, members_can_edit, created_at")
    .eq("id", groupId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!group) return null;

  const { data: members } = await supabase
    .from("group_members")
    .select("id, role, can_edit, contact:contacts(id, name, email, linked_profile_id)")
    .eq("group_id", groupId)
    .order("created_at");

  const { data: expenses } = await supabase
    .from("expenses")
    .select(
      "id, description, amount, category, created_at, paid_by_member_id, expense_splits(member_id, share_amount)",
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  return {
    group: group as Group,
    members: (members ?? []) as unknown as GroupMemberView[],
    expenses: (expenses ?? []) as unknown as ExpenseView[],
  };
}
