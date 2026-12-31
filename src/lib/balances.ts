// flow.md step 17. "Who owes whom" from expenses + splits. All math in paise
// (integers) so nothing drifts; callers convert back to rupees for display.

export type Transfer = { from: string; to: string; amount: number }; // amount in rupees

type ExpenseLike = {
  amount: number | string;
  paid_by_member_id: string;
  expense_splits: { member_id: string; share_amount: number | string }[];
};

const paise = (v: number | string) => Math.round(Number(v) * 100);

// Net position per member in paise: what they paid minus what they owe. Members
// with no activity simply don't appear. Sums to 0 because each expense's splits
// sum to its amount (guaranteed by equalSplit on insert/update).
export function netBalances(expenses: ExpenseLike[]): Map<string, number> {
  const net = new Map<string, number>();
  const add = (id: string, p: number) => net.set(id, (net.get(id) ?? 0) + p);
  for (const e of expenses) {
    add(e.paid_by_member_id, paise(e.amount));
    for (const s of e.expense_splits) add(s.member_id, -paise(s.share_amount));
  }
  return net;
}

// Greedy settle-up: match biggest debtor to biggest creditor until everyone is
// zero. Deterministic. ponytail: greedy heuristic, not the provably-fewest
// transfers (that's NP-hard) — swap for an exact solver only if anyone counts.
export function settle(net: Map<string, number>): Transfer[] {
  const creditors: { id: string; v: number }[] = [];
  const debtors: { id: string; v: number }[] = [];
  for (const [id, v] of net) {
    if (v > 0) creditors.push({ id, v });
    else if (v < 0) debtors.push({ id, v: -v });
  }
  creditors.sort((a, b) => b.v - a.v);
  debtors.sort((a, b) => b.v - a.v);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].v, creditors[j].v);
    if (pay > 0) transfers.push({ from: debtors[i].id, to: creditors[j].id, amount: pay / 100 });
    debtors[i].v -= pay;
    creditors[j].v -= pay;
    if (debtors[i].v === 0) i++;
    if (creditors[j].v === 0) j++;
  }
  return transfers;
}
