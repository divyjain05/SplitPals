import Link from "next/link";
import { listGroups, listExpenseRows } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { StatTile, BarList, type BarItem } from "@/features/analytics/analytics-ui";

const p = (v: string | number) => Math.round(Number(v) * 100);

export default async function AnalyticsPage() {
  const [groups, rows, currency] = await Promise.all([
    listGroups(),
    listExpenseRows(),
    getUserCurrency(),
  ]);
  const sym = symbolFor(currency);
  const money = (paise: number) =>
    sym + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const groupName = new Map(groups.map((g) => [g.id, g.name]));

  const grand = rows.reduce((t, r) => t + p(r.amount), 0);

  const byCat = new Map<string, number>();
  const byGroup = new Map<string, number>();
  for (const r of rows) {
    byCat.set(r.category, (byCat.get(r.category) ?? 0) + p(r.amount));
    byGroup.set(r.group_id, (byGroup.get(r.group_id) ?? 0) + p(r.amount));
  }

  // Last 6 months, oldest → newest.
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString("en-IN", { month: "short", year: "2-digit" }),
    };
  });
  const monthTotals = new Map(months.map((m) => [m.key, 0]));
  for (const r of rows) {
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (monthTotals.has(key)) monthTotals.set(key, (monthTotals.get(key) ?? 0) + p(r.amount));
  }

  const catItems: BarItem[] = [...byCat.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
  const groupItems: BarItem[] = [...byGroup.entries()]
    .map(([id, value]) => ({ label: groupName.get(id) ?? "—", value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  const monthItems: BarItem[] = months.map((m) => ({
    label: m.label,
    value: monthTotals.get(m.key) ?? 0,
  }));

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6">
        <Link href="/" className="text-sm text-muted transition hover:text-ink">
          ← Home
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Analytics</h1>
        <p className="mt-1 text-sm text-muted">Across all your groups</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Total spent" value={money(grand)} />
        <StatTile label="Groups" value={String(groups.length)} />
        <StatTile label="Expenses" value={String(rows.length)} />
        <StatTile
          label="Avg / expense"
          value={money(rows.length ? Math.round(grand / rows.length) : 0)}
        />
      </div>

      {rows.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          No expenses yet — add some in a group and your analytics will appear here.
        </div>
      ) : (
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Spending by category</h2>
            <BarList items={catItems} format={money} />
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Spending by group</h2>
            <BarList items={groupItems} format={money} />
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Last 6 months</h2>
            <BarList items={monthItems} format={money} />
          </section>
        </div>
      )}
    </main>
  );
}
