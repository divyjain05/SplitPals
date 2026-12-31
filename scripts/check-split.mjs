// Runnable check for the money-split invariant: shares must always sum back to
// the exact amount. Run: node scripts/check-split.mjs  (Node 24 strips the TS types)
import assert from "node:assert";
import { equalSplit } from "../src/lib/split.ts";

const sumPaise = (rows) => rows.reduce((t, r) => t + Math.round(r.share_amount * 100), 0);

// even split
assert.strictEqual(sumPaise(equalSplit(100, ["a", "b"])), 10000);

// uneven: 100 / 3 -> 33.34, 33.33, 33.33
let r = equalSplit(100, ["a", "b", "c"]);
assert.strictEqual(sumPaise(r), 10000);
assert.deepStrictEqual(
  r.map((x) => x.share_amount),
  [33.34, 33.33, 33.33],
);

// tiny amount: 0.01 among 3 -> one person pays 0.01, others 0
r = equalSplit(0.01, ["a", "b", "c"]);
assert.strictEqual(sumPaise(r), 1);
assert.deepStrictEqual(
  r.map((x) => x.share_amount),
  [0.01, 0, 0],
);

// clean quarters: 10 / 4 -> 2.50 each
assert.strictEqual(sumPaise(equalSplit(10, ["a", "b", "c", "d"])), 1000);

// single member gets the whole amount
assert.deepStrictEqual(equalSplit(42.5, ["solo"]), [{ member_id: "solo", share_amount: 42.5 }]);

console.log("equalSplit: all checks passed");
