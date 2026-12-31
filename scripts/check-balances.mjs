// Runnable check for balances: nets sum to zero, and applying the suggested
// transfers settles everyone. Run: node scripts/check-balances.mjs  (Node 24 strips TS types)
import assert from "node:assert";
import { netBalances, settle } from "../src/lib/balances.ts";

const exp = (amount, paidBy, shares) => ({
  amount,
  paid_by_member_id: paidBy,
  expense_splits: Object.entries(shares).map(([member_id, share_amount]) => ({
    member_id,
    share_amount,
  })),
});

// Apply transfers to the net map; everyone must end at exactly 0.
function applied(net, transfers) {
  const m = new Map(net);
  for (const t of transfers) {
    m.set(t.from, (m.get(t.from) ?? 0) + Math.round(t.amount * 100));
    m.set(t.to, (m.get(t.to) ?? 0) - Math.round(t.amount * 100));
  }
  return [...m.values()];
}

// A pays 100, split 50/50 with B.
let net = netBalances([exp(100, "A", { A: 50, B: 50 })]);
assert.strictEqual(net.get("A"), 5000);
assert.strictEqual(net.get("B"), -5000);
let t = settle(net);
assert.deepStrictEqual(t, [{ from: "B", to: "A", amount: 50 }]);
assert.ok(applied(net, t).every((v) => v === 0));

// A pays 90 split three ways (uneven: 30.00/30.00/30.00).
net = netBalances([exp(90, "A", { A: 30, B: 30, C: 30 })]);
assert.strictEqual([...net.values()].reduce((s, v) => s + v, 0), 0);
t = settle(net);
assert.ok(applied(net, t).every((v) => v === 0));

// Two expenses that cancel out -> no transfers.
net = netBalances([exp(100, "A", { A: 50, B: 50 }), exp(100, "B", { A: 50, B: 50 })]);
assert.strictEqual(net.get("A"), 0);
assert.strictEqual(net.get("B"), 0);
assert.deepStrictEqual(settle(net), []);

// Uneven real split (100/3 = 33.34/33.33/33.33) still nets to 0 and settles.
net = netBalances([exp(100, "A", { A: 33.34, B: 33.33, C: 33.33 })]);
assert.strictEqual([...net.values()].reduce((s, v) => s + v, 0), 0);
assert.ok(applied(net, settle(net)).every((v) => v === 0));

// No expenses -> empty.
assert.strictEqual(netBalances([]).size, 0);
assert.deepStrictEqual(settle(new Map()), []);

console.log("balances: all checks passed");
