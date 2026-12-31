"use client";

import { useState } from "react";

type Settlement = { key: string; from: string; to: string; amount: number };

// Marking settled is a visual aid only — it does not change balances and resets
// on reload. ponytail: client state; wire a settlements table if it must persist.
export function SettlementsList({ settlements, sym }: { settlements: Settlement[]; sym: string }) {
  const [settled, setSettled] = useState<Set<string>>(new Set());

  const toggle = (key: string) =>
    setSettled((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // Unsettled keep their order; settled sink to the bottom.
  const ordered = [
    ...settlements.filter((s) => !settled.has(s.key)),
    ...settlements.filter((s) => settled.has(s.key)),
  ];

  return (
    <ul className="space-y-1.5 text-sm">
      {ordered.map((s) => {
        const done = settled.has(s.key);
        return (
          <li key={s.key} className={`flex items-center gap-2 transition ${done ? "opacity-50" : ""}`}>
            <div className={`flex flex-1 items-center gap-2 ${done ? "line-through" : ""}`}>
              <span>{s.from}</span>
              <span className="text-muted">→</span>
              <span>{s.to}</span>
              <span className="ml-auto font-semibold text-primary-dark">
                {sym}
                {s.amount.toFixed(2)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggle(s.key)}
              className="shrink-0 rounded-md border border-line px-2 py-0.5 text-xs text-muted transition hover:text-ink"
            >
              {done ? "Undo" : "Settled"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
