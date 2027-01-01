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

// Total spent per group, keyed by group id. One query — RLS already limits the
// rows to the user's groups. ponytail: sums all visible expense rows in JS;
// move to a DB view/RPC only if a user ever has enough expenses to feel it.
export async function groupExpenseTotals(): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("expenses").select("group_id, amount");
  const totals = new Map<string, number>();
  for (const r of (data ?? []) as { group_id: string; amount: string | number }[]) {
    totals.set(r.group_id, (totals.get(r.group_id) ?? 0) + Number(r.amount));
  }
  return totals;
}

export type ExpenseRow = {
  group_id: string;
  description: string;
  category: string;
  amount: string | number;
  created_at: string;
};

// Every expense the user can see (RLS limits to their groups) — for the overall
// analytics page. One query; aggregation happens in JS.
export async function listExpenseRows(): Promise<ExpenseRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("expenses")
    .select("group_id, description, category, amount, created_at");
  return (data ?? []) as ExpenseRow[];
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

export type ActivityView = {
  id: string;
  action: string;
  entity_type: string;
  summary: string;
  created_at: string;
};

// One group plus its members (with the contact behind each). Returns null when
// the group doesn't exist or RLS hides it (not a member) — the page 404s then.
export async function getGroupDetail(groupId: string): Promise<{
  group: Group;
  members: GroupMemberView[];
  expenses: ExpenseView[];
  activity: ActivityView[];
  isAdmin: boolean;
  canEdit: boolean;
} | null> {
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

  // ponytail: newest 50, no pagination — add it when a group's log outgrows one view.
  const { data: activity } = await supabase
    .from("activity_logs")
    .select("id, action, entity_type, summary, created_at")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(50);

  // Authorization comes from the same SECURITY DEFINER helpers RLS uses, keyed
  // off auth.uid() in the token — no fragile auth-server round-trip, no logic
  // duplicated in TS. The admin is always an editor (can_edit_group includes it).
  const [{ data: isAdmin }, { data: canEdit }] = await Promise.all([
    supabase.rpc("is_group_admin", { gid: groupId }),
    supabase.rpc("can_edit_group", { gid: groupId }),
  ]);

  return {
    group: group as Group,
    members: (members ?? []) as unknown as GroupMemberView[],
    expenses: (expenses ?? []) as unknown as ExpenseView[],
    activity: (activity ?? []) as ActivityView[],
    isAdmin: !!isAdmin,
    canEdit: !!canEdit,
  };
}
