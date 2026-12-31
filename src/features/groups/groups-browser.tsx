"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { symbolFor } from "@/lib/currency";

export type GroupCard = { id: string; name: string; total: number; createdAt: string };

type SortKey = "recent" | "name" | "total";

export function GroupsBrowser({ groups, currency }: { groups: GroupCard[]; currency: string }) {
  const sym = symbolFor(currency);
  const money = (v: number) =>
    sym + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [showFilters, setShowFilters] = useState(false);
  const [minTotal, setMinTotal] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const activeFilters = [minTotal, from, to].filter(Boolean).length;

  const filtered = useMemo(() => {
    const min = Number(minTotal) || 0;
    const fromT = from ? new Date(from).getTime() : null;
    const toT = to ? new Date(to).getTime() + 86_400_000 : null; // inclusive end-of-day
    const dir = order === "asc" ? 1 : -1;

    return groups
      .filter((g) => {
        if (q && !g.name.toLowerCase().includes(q.toLowerCase())) return false;
        if (min && g.total < min) return false;
        const t = new Date(g.createdAt).getTime();
        if (fromT !== null && t < fromT) return false;
        if (toT !== null && t >= toT) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name) * dir;
        if (sortBy === "total") return (a.total - b.total) * dir;
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
      });
  }, [groups, q, sortBy, order, minTotal, from, to]);

  if (groups.length === 0) {
    return (
      <div className="card p-10 text-center text-muted">
        No groups yet. Create your first one above.
      </div>
    );
  }

  return (
    <div>
      {/* Controls */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" strokeLinecap="round" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search groups…"
            className="field pl-9"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="field w-auto"
            aria-label="Sort by"
          >
            <option value="recent">Recent</option>
            <option value="name">Name</option>
            <option value="total">Total spent</option>
          </select>
          <button
            type="button"
            onClick={() => setOrder((o) => (o === "asc" ? "desc" : "asc"))}
            className="btn-ghost w-11 px-0"
            aria-label={order === "asc" ? "Ascending" : "Descending"}
            title={order === "asc" ? "Ascending" : "Descending"}
          >
            {order === "asc" ? "↑" : "↓"}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`btn-ghost ${showFilters || activeFilters ? "border-primary text-primary-dark" : ""}`}
          >
            Filters{activeFilters ? ` (${activeFilters})` : ""}
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {showFilters ? (
        <div className="card mb-5 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="label">Min total (₹)</span>
              <input
                value={minTotal}
                onChange={(e) => setMinTotal(e.target.value)}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Created from</span>
              <input
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                type="date"
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Created to</span>
              <input value={to} onChange={(e) => setTo(e.target.value)} type="date" className="field" />
            </label>
          </div>
          {activeFilters ? (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMinTotal("");
                  setFrom("");
                  setTo("");
                }}
                className="text-sm font-medium text-red-600 hover:text-red-700"
              >
                Clear filters
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-muted">No groups match your filters.</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((group) => (
            <li key={group.id}>
              <Link
                href={`/group/${group.id}`}
                className="card flex items-center gap-3 p-4 transition hover:shadow-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/30 text-base font-bold text-primary-dark">
                  {group.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{group.name}</span>
                  <span className="text-xs text-muted">{money(group.total)} total</span>
                </span>
                <span className="text-muted">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
