"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { equalSplit } from "@/lib/split";
import { logActivity } from "@/server/db/activity";

export type AddExpenseInput = {
  groupId: string;
  description: string;
  amount: number; // in whole currency units, e.g. rupees
  category: string;
  paidByMemberId: string;
  splitMemberIds: string[];
  clientToken: string; // generated per form instance; idempotency key
};

export type UpdateExpenseInput = {
  expenseId: string;
  description: string;
  amount: number;
  category: string;
  paidByMemberId: string;
  splitMemberIds: string[];
};

export type ExpenseResult = { ok?: boolean; error?: string };

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type ExpenseFields = Omit<AddExpenseInput, "groupId" | "clientToken">;

// Shared validation for add + update. Never trusts client-supplied member ids —
// payer and split must belong to this group. Returns cleaned values or an error.
async function validateFields(
  supabase: SupabaseClient,
  groupId: string,
  input: ExpenseFields,
): Promise<
  { description: string; amount: number; category: string; splitIds: string[] } | { error: string }
> {
  const description = input.description?.trim();
  if (!description) return { error: "Description is required." };
  const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
  if (!(amount > 0)) return { error: "Amount must be greater than 0." };
  const category = input.category?.trim() || "Misc";

  const { data: gm } = await supabase.from("group_members").select("id").eq("group_id", groupId);
  const valid = new Set((gm ?? []).map((m) => (m as { id: string }).id));
  if (!valid.has(input.paidByMemberId)) return { error: "Invalid payer." };
  const splitIds = [...new Set(input.splitMemberIds)].filter((id) => valid.has(id));
  if (!splitIds.length) return { error: "Pick at least one person to split between." };

  return { description, amount, category, splitIds };
}

// flow.md step 14. Idempotent: a double-clicked submit reuses clientToken, and
// UNIQUE(group_id, client_token) turns the second insert into a no-op.
export async function addExpense(input: AddExpenseInput): Promise<ExpenseResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  // flow.md step 13 guard: app-level check for a clear message; RLS
  // (expenses_insert -> can_edit_group) is the hard backstop. Reuses the DB
  // helper so the two can't drift.
  const { data: editable } = await supabase.rpc("can_edit_group", { gid: input.groupId });
  if (!editable) return { error: "You don't have permission to add expenses here." };

  const f = await validateFields(supabase, input.groupId, input);
  if ("error" in f) return { error: f.error };
  const { description, amount, category, splitIds } = f;

  // Insert the expense. Server-generated id + no .select() avoids the RLS
  // insert-returning trap (see memory: rls-insert-select-trap).
  const expenseId = randomUUID();
  const { error: expErr } = await supabase.from("expenses").insert({
    id: expenseId,
    group_id: input.groupId,
    description,
    amount,
    category,
    paid_by_member_id: input.paidByMemberId,
    created_by: user.id,
    client_token: input.clientToken,
  });
  if (expErr) {
    if (expErr.code === "23505") return { ok: true }; // same token -> already added
    return { error: expErr.message };
  }

  // ponytail: equal split only; custom/percentage splits when someone needs them.
  const splits = equalSplit(amount, splitIds).map((s) => ({ expense_id: expenseId, ...s }));
  const { error: splitErr } = await supabase.from("expense_splits").insert(splits);
  if (splitErr) return { error: splitErr.message };

  await logActivity(supabase, {
    groupId: input.groupId,
    actorProfileId: user.id,
    action: "created",
    entityType: "expense",
    entityId: expenseId,
    summary: `Added "${description}" — ₹${amount.toFixed(2)}`,
  });

  revalidatePath(`/group/${input.groupId}`);
  return { ok: true };
}

// flow.md step 15. Group is derived from the expense (read under RLS), so a
// forged groupId can't be used to delete another group's expense. Splits
// cascade via the expense_splits FK. RLS (expenses_delete) is the hard guard.
export async function deleteExpense(expenseId: string): Promise<ExpenseResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  const { data: exp } = await supabase
    .from("expenses")
    .select("group_id, description")
    .eq("id", expenseId)
    .maybeSingle();
  if (!exp) return { error: "Expense not found." };
  const { group_id: groupId, description } = exp as { group_id: string; description: string };

  const { data: editable } = await supabase.rpc("can_edit_group", { gid: groupId });
  if (!editable) return { error: "You don't have permission to delete expenses here." };

  const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
  if (error) return { error: error.message };

  await logActivity(supabase, {
    groupId,
    actorProfileId: user.id,
    action: "deleted",
    entityType: "expense",
    entityId: expenseId,
    summary: `Deleted "${description}"`,
  });

  revalidatePath(`/group/${groupId}`);
  return { ok: true };
}

// flow.md step 15. Group derived from the stored expense (under RLS) so a forged
// id can't touch another group's expense. Splits are replaced wholesale — the
// simplest correct way to reflect a changed amount or member set.
export async function updateExpense(input: UpdateExpenseInput): Promise<ExpenseResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  const { data: exp } = await supabase
    .from("expenses")
    .select("group_id")
    .eq("id", input.expenseId)
    .maybeSingle();
  if (!exp) return { error: "Expense not found." };
  const groupId = (exp as { group_id: string }).group_id;

  const { data: editable } = await supabase.rpc("can_edit_group", { gid: groupId });
  if (!editable) return { error: "You don't have permission to edit expenses here." };

  const f = await validateFields(supabase, groupId, input);
  if ("error" in f) return { error: f.error };

  const { error: upErr } = await supabase
    .from("expenses")
    .update({
      description: f.description,
      amount: f.amount,
      category: f.category,
      paid_by_member_id: input.paidByMemberId,
    })
    .eq("id", input.expenseId);
  if (upErr) return { error: upErr.message };

  const { error: delErr } = await supabase
    .from("expense_splits")
    .delete()
    .eq("expense_id", input.expenseId);
  if (delErr) return { error: delErr.message };
  const splits = equalSplit(f.amount, f.splitIds).map((s) => ({ expense_id: input.expenseId, ...s }));
  const { error: insErr } = await supabase.from("expense_splits").insert(splits);
  if (insErr) return { error: insErr.message };

  await logActivity(supabase, {
    groupId,
    actorProfileId: user.id,
    action: "updated",
    entityType: "expense",
    entityId: input.expenseId,
    summary: `Edited "${f.description}" — ₹${f.amount.toFixed(2)}`,
  });

  revalidatePath(`/group/${groupId}`);
  return { ok: true };
}
