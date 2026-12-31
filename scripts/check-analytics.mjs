// Runnable checks for analytics invariants. Run: node scripts/check-analytics.mjs
import assert from "node:assert";
import { total, categoryTotals, memberStats } from "../src/lib/analytics.ts";

const exp = (amount, category, paidBy, shares) => ({
  amount,
  category,
  paid_by_member_id: paidBy,
  expense_splits: Object.entries(shares).map(([member_id, share_amount]) => ({
    member_id,
    share_amount,
  })),
});

const data = [
  exp(100, "Food", "A", { A: 50, B: 50 }),
  exp(90, "Travel", "B", { A: 30, B: 30, C: 30 }),
  exp(60, "Food", "A", { A: 20, B: 20, C: 20 }),
];

// total in paise
assert.strictEqual(total(data), 25000);

// category totals sum to the grand total
const cats = categoryTotals(data);
assert.strictEqual(cats.get("Food"), 16000);
assert.strictEqual(cats.get("Travel"), 9000);
assert.strictEqual([...cats.values()].reduce((s, v) => s + v, 0), total(data));

// member stats: paid and share each sum to total; net sums to 0
const stats = memberStats(data);
const sum = (k) => [...stats.values()].reduce((s, m) => s + m[k], 0);
assert.strictEqual(sum("paid"), total(data));
assert.strictEqual(sum("share"), total(data));
assert.strictEqual(sum("net"), 0);

// A paid 160 (100+60), share 100 (50+30+20... wait A owes 50+30+20=100), net +60
assert.strictEqual(stats.get("A").paid, 16000);
assert.strictEqual(stats.get("A").share, 10000);
assert.strictEqual(stats.get("A").net, 6000);

// empty input
assert.strictEqual(total([]), 0);
assert.strictEqual(categoryTotals([]).size, 0);
assert.strictEqual(memberStats([]).size, 0);

console.log("analytics: all checks passed");
