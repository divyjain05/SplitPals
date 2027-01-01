import Link from "next/link";
import { ArrowLeft, Wallet, TrendingUp, BarChart3, PieChart, Users, Clock } from "lucide-react";
import { listGroups, listExpenseRows } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { HeroCard, StatCard, PanelCard } from "@/features/analytics/analytics-ui";
import { MonthlyBars, Donut } from "@/features/analytics/charts";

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

  const byGroup = new Map<string, number>();
  for (const r of rows) byGroup.set(r.group_id, (byGroup.get(r.group_id) ?? 0) + p(r.amount));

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

  const groupSpending = [...byGroup.entries()]
    .map(([id, paise]) => ({ id, name: groupName.get(id) ?? "—", value: paise }))
    .sort((a, b) => b.value - a.value);

  const monthlyData = months.map((m) => ({
    name: m.label,
    amount: Math.round((monthTotals.get(m.key) ?? 0) / 100),
  }));
  const donutData = groupSpending.slice(0, 5).map((g) => ({ name: g.name, value: g.value / 100 }));

  const recent = [...rows]
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    .slice(0, 6);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>
      <h1 className="mt-2 mb-8 text-3xl font-bold">Analytics Overview</h1>

      {rows.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          No expenses yet — add some in a group and your analytics will appear here.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <HeroCard
              label="Total lifetime spending"
              value={money(grand)}
              hint={`${rows.length} expense${rows.length === 1 ? "" : "s"} across ${groups.length} group${groups.length === 1 ? "" : "s"}`}
              icon={<Wallet className="h-6 w-6" />}
            />
            <StatCard
              label="Top spending group"
              value={groupSpending[0]?.name ?? "—"}
              hint={groupSpending[0] ? money(groupSpending[0].value) : undefined}
              icon={<TrendingUp className="h-6 w-6" />}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <PanelCard title="Monthly spending (last 6 months)" icon={<BarChart3 className="h-5 w-5 text-primary" />}>
              <MonthlyBars data={monthlyData} sym={sym} />
            </PanelCard>
            <PanelCard title="Spending by group (top 5)" icon={<PieChart className="h-5 w-5 text-primary-dark" />}>
              <Donut data={donutData} sym={sym} />
            </PanelCard>
          </div>

          {/* Per-group cards */}
          <div>
            <h3 className="mb-4 text-lg font-bold">Group analytics</h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {groupSpending.map((g) => (
                <Link
                  key={g.id}
                  href={`/group/${g.id}/analytics`}
                  className="card group p-6 transition hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/30 text-primary transition group-hover:bg-accent/50">
                      <Users className="h-6 w-6" />
                    </span>
                    <TrendingUp className="h-5 w-5 text-line transition group-hover:text-primary" />
                  </div>
                  <h4 className="mb-1 text-lg font-bold">{g.name}</h4>
                  <p className="text-sm text-muted">
                    Total spent: <span className="font-semibold text-ink">{money(g.value)}</span>
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent activity */}
          <section className="card overflow-hidden">
            <h3 className="flex items-center gap-2 border-b border-line p-5 text-lg font-bold">
              <Clock className="h-5 w-5 text-primary" /> Recent activity
            </h3>
            <ul className="divide-y divide-line">
              {recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 p-4 transition hover:bg-canvas">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.description}</p>
                    <p className="text-xs text-muted">
                      {new Date(r.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })} ·{" "}
                      {groupName.get(r.group_id) ?? "—"}
                    </p>
                  </div>
                  <p className="shrink-0 font-bold">{money(p(r.amount))}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
