// Pure analytics over expenses + splits. All sums in paise (integers) so nothing
// drifts; callers divide by 100 for display. Mirrors balances.ts conventions.

type ExpenseLike = {
  amount: number | string;
  category: string;
  paid_by_member_id: string;
  expense_splits: { member_id: string; share_amount: number | string }[];
};

const paise = (v: number | string) => Math.round(Number(v) * 100);

export function total(expenses: ExpenseLike[]): number {
  return expenses.reduce((t, e) => t + paise(e.amount), 0);
}

// Spend per category, paise. Insertion order preserved; callers sort.
export function categoryTotals(expenses: ExpenseLike[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of expenses) m.set(e.category, (m.get(e.category) ?? 0) + paise(e.amount));
  return m;
}

export type MemberStat = { id: string; paid: number; share: number; net: number };

// Per-member paid (as payer), share (owed via splits), and net = paid − share,
// all in paise. net sums to 0 across members (splits sum to each expense).
export function memberStats(expenses: ExpenseLike[]): Map<string, MemberStat> {
  const m = new Map<string, MemberStat>();
  const get = (id: string) => {
    let s = m.get(id);
    if (!s) {
      s = { id, paid: 0, share: 0, net: 0 };
      m.set(id, s);
    }
    return s;
  };
  for (const e of expenses) {
    get(e.paid_by_member_id).paid += paise(e.amount);
    for (const sp of e.expense_splits) get(sp.member_id).share += paise(sp.share_amount);
  }
  for (const s of m.values()) s.net = s.paid - s.share;
  return m;
}
