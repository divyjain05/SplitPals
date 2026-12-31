"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addExpense, updateExpense } from "@/server/actions/expenses";

type Member = { id: string; name: string };
const CATEGORIES = ["Food", "Travel", "Stay", "Shopping", "Misc"];

// One form for both adding and editing. Pass `expense` to edit it; omit for add.
export function ExpenseForm({
  groupId,
  members,
  defaultPayerId,
  expense,
  onDone,
}: {
  groupId: string;
  members: Member[];
  defaultPayerId: string;
  expense?: {
    id: string;
    description: string;
    amount: number;
    category: string;
    paidByMemberId: string;
    splitMemberIds: string[];
  };
  onDone?: () => void;
}) {
  const editing = !!expense;
  const router = useRouter();
  const [description, setDescription] = useState(expense?.description ?? "");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [category, setCategory] = useState(expense?.category ?? "Misc");
  const [paidBy, setPaidBy] = useState(
    expense?.paidByMemberId ?? defaultPayerId ?? members[0]?.id ?? "",
  );
  const [split, setSplit] = useState<Set<string>>(
    new Set(expense?.splitMemberIds ?? members.map((m) => m.id)),
  );
  // Idempotency key, add-mode only — an update is naturally idempotent.
  const [token, setToken] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle(id: string) {
    setSplit((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function submit() {
    setError(null);
    const amt = Number(amount);
    if (!description.trim()) return setError("Description is required.");
    if (!(amt > 0)) return setError("Enter an amount greater than 0.");
    if (split.size === 0) return setError("Pick at least one person to split between.");

    start(async () => {
      const res = expense
        ? await updateExpense({
            expenseId: expense.id,
            description,
            amount: amt,
            category,
            paidByMemberId: paidBy,
            splitMemberIds: [...split],
          })
        : await addExpense({
            groupId,
            description,
            amount: amt,
            category,
            paidByMemberId: paidBy,
            splitMemberIds: [...split],
            clientToken: token,
          });
      if (res.error) {
        setError(res.error);
        return;
      }
      if (editing) {
        router.refresh();
        onDone?.();
        return;
      }
      // Add mode: clear the form and mint a fresh token so the next expense
      // isn't rejected as a duplicate of this one.
      setDescription("");
      setAmount("");
      setCategory("Misc");
      setSplit(new Set(members.map((m) => m.id)));
      setToken(crypto.randomUUID());
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-4">
      <h2 className="text-sm font-semibold">{editing ? "Edit expense" : "Add an expense"}</h2>

      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="What was it for?"
        className="w-full rounded border border-gray-300 p-2"
      />

      <div className="flex gap-2">
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder="Amount (₹)"
          className="w-36 rounded border border-gray-300 p-2"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded border border-gray-300 p-2"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Paid by</span>
        <select
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          className="w-full rounded border border-gray-300 p-2"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="mb-1 text-sm text-gray-600">Split between</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-sm"
            >
              <input type="checkbox" checked={split.has(m.id)} onChange={() => toggle(m.id)} />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <button
          onClick={submit}
          disabled={pending}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {pending
            ? editing
              ? "Saving…"
              : "Adding…"
            : editing
              ? "Save changes"
              : "Add expense"}
        </button>
        {editing ? (
          <button
            onClick={() => onDone?.()}
            disabled={pending}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </div>
  );
}
