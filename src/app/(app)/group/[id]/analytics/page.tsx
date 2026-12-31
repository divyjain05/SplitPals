import Link from "next/link";
import { notFound } from "next/navigation";
import { getGroupDetail } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { total, categoryTotals, memberStats } from "@/lib/analytics";
import { StatTile, BarList, type BarItem } from "@/features/analytics/analytics-ui";

export default async function GroupAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getGroupDetail(id);
  if (!detail) notFound();
  const { group, members, expenses } = detail;

  const sym = symbolFor(await getUserCurrency());
  const money = (paise: number) =>
    sym + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signed = (paise: number) => (paise < 0 ? "−" : "+") + money(Math.abs(paise));

  const grand = total(expenses);
  const stats = memberStats(expenses);

  const people = members
    .map((m) => {
      const s = stats.get(m.id);
      return {
        name: m.contact.name,
        paid: s?.paid ?? 0,
        share: s?.share ?? 0,
        net: s?.net ?? 0,
      };
    })
    .sort((a, b) => b.share - a.share);

  const catItems: BarItem[] = [...categoryTotals(expenses).entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  const netItems: BarItem[] = [...people]
    .sort((a, b) => b.net - a.net)
    .map((p) => ({ label: p.name, value: p.net, tone: p.net < 0 ? "negative" : "primary" }));

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6">
        <Link href={`/group/${group.id}`} className="text-sm text-muted transition hover:text-ink">
          ← {group.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Analytics</h1>
        <p className="mt-1 text-sm text-muted">Who paid, who owes, where it went</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Total spent" value={money(grand)} />
        <StatTile label="Expenses" value={String(expenses.length)} />
        <StatTile
          label="Avg / expense"
          value={money(expenses.length ? Math.round(grand / expenses.length) : 0)}
        />
        <StatTile label="Members" value={String(members.length)} />
      </div>

      {expenses.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          No expenses yet — add some to see the breakdown.
        </div>
      ) : (
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Spending by category</h2>
            <BarList items={catItems} format={money} />
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Per-person breakdown</h2>
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[26rem] text-sm">
                <thead>
                  <tr className="text-left text-xs tracking-wide text-muted uppercase">
                    <th className="px-2 py-2 font-medium">Member</th>
                    <th className="px-2 py-2 text-right font-medium">Paid</th>
                    <th className="px-2 py-2 text-right font-medium">Share</th>
                    <th className="px-2 py-2 text-right font-medium">Net</th>
                    <th className="px-2 py-2 text-right font-medium">% of total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {people.map((pr) => (
                    <tr key={pr.name}>
                      <td className="px-2 py-2 font-medium">{pr.name}</td>
                      <td className="px-2 py-2 text-right">{money(pr.paid)}</td>
                      <td className="px-2 py-2 text-right">{money(pr.share)}</td>
                      <td
                        className={`px-2 py-2 text-right font-semibold ${
                          pr.net < 0 ? "text-red-600" : "text-primary-dark"
                        }`}
                      >
                        {signed(pr.net)}
                      </td>
                      <td className="px-2 py-2 text-right text-muted">
                        {grand ? ((pr.share / grand) * 100).toFixed(1) : "0.0"}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">
              Net = paid − share. <span className="text-primary-dark">Positive</span> is owed back;{" "}
              <span className="text-red-600">negative</span> still owes.
            </p>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Net position by member</h2>
            <BarList items={netItems} format={signed} />
          </section>
        </div>
      )}
    </main>
  );
}
