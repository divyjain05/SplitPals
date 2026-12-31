"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AddExpenseInput = {
  groupId: string;
  description: string;
  amount: number; // in whole currency units, e.g. rupees
  category: string;
  paidByMemberId: string;
  splitMemberIds: string[];
  clientToken: string; // generated per form instance; idempotency key
};

export type ExpenseResult = { ok?: boolean; error?: string };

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

  const description = input.description?.trim();
  if (!description) return { error: "Description is required." };
  const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
  if (!(amount > 0)) return { error: "Amount must be greater than 0." };
  const category = input.category?.trim() || "Misc";

  // Don't trust client-supplied member ids — keep only ones in this group.
  const { data: gm } = await supabase
    .from("group_members")
    .select("id")
    .eq("group_id", input.groupId);
  const valid = new Set((gm ?? []).map((m) => (m as { id: string }).id));
  if (!valid.has(input.paidByMemberId)) return { error: "Invalid payer." };
  const splitIds = [...new Set(input.splitMemberIds)].filter((id) => valid.has(id));
  if (!splitIds.length) return { error: "Pick at least one person to split between." };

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

  const { error: splitErr } = await supabase
    .from("expense_splits")
    .insert(equalSplit(amount, splitIds, expenseId));
  if (splitErr) return { error: splitErr.message };

  revalidatePath(`/group/${input.groupId}`);
  return { ok: true };
}

// Split amount equally in paise so the shares always sum back to the exact
// amount (the first `remainder` members absorb the leftover paise).
// ponytail: equal split only; custom/percentage splits when someone needs them.
function equalSplit(amount: number, memberIds: string[], expenseId: string) {
  const n = memberIds.length;
  const totalPaise = Math.round(amount * 100);
  const base = Math.floor(totalPaise / n);
  let remainder = totalPaise - base * n;
  return memberIds.map((member_id) => {
    const paise = base + (remainder-- > 0 ? 1 : 0);
    return { expense_id: expenseId, member_id, share_amount: paise / 100 };
  });
}
