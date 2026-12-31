"use client";

import { useState } from "react";
import { ExpenseForm } from "./expense-form";
import { DangerAction } from "@/components/ui/danger-action";
import { deleteExpense } from "@/server/actions/expenses";
import { symbolFor } from "@/lib/currency";

type Member = { id: string; name: string };
type Expense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  paidByMemberId: string;
  splitMemberIds: string[];
};

export function ExpenseRow({
  groupId,
  members,
  canEdit,
  currency,
  expense,
  payerName,
}: {
  groupId: string;
  members: Member[];
  canEdit: boolean;
  currency: string;
  expense: Expense;
  payerName: string;
}) {
  const [editing, setEditing] = useState(false);
  const money = (v: number) => symbolFor(currency) + v.toFixed(2);

  if (editing) {
    return (
      <li className="py-3">
        <ExpenseForm
          groupId={groupId}
          members={members}
          defaultPayerId={expense.paidByMemberId}
          currency={currency}
          expense={expense}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">{expense.description}</span>
        <div className="flex shrink-0 items-center gap-3">
          <span className="font-semibold">{money(expense.amount)}</span>
          {canEdit ? (
            <>
              <button
                onClick={() => setEditing(true)}
                className="text-sm text-muted transition hover:text-primary-dark"
              >
                Edit
              </button>
              <DangerAction
                action={deleteExpense.bind(null, expense.id)}
                confirm={`Delete "${expense.description}"?`}
                label="Delete"
                pendingLabel="Deleting…"
              />
            </>
          ) : null}
        </div>
      </div>
      <div className="mt-0.5 text-sm text-muted">
        {expense.category} · paid by {payerName} · split among {expense.splitMemberIds.length}
      </div>
    </li>
  );
}
