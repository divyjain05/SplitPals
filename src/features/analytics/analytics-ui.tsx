// Presentational analytics primitives (no client state). One series color so the
// whole dashboard reads as one system; red reserved for a negative (owing) net.

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-muted">{sub}</p> : null}
    </div>
  );
}

export type BarItem = { label: string; value: number; tone?: "primary" | "negative" };

export function BarList({ items, format }: { items: BarItem[]; format: (v: number) => string }) {
  if (items.length === 0) return <p className="text-sm text-muted">No data yet.</p>;
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  return (
    <ul className="space-y-2.5">
      {items.map((it, idx) => (
        <li key={idx}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{it.label}</span>
            <span
              className={`shrink-0 font-semibold ${
                it.tone === "negative" ? "text-red-600" : "text-primary-dark"
              }`}
            >
              {format(it.value)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-canvas">
            <div
              className={`h-full rounded-full ${it.tone === "negative" ? "bg-red-400" : "bg-primary"}`}
              style={{ width: `${(Math.abs(it.value) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
