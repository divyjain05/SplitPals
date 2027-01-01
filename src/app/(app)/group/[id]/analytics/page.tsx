import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getGroupDetail } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { total, categoryTotals, memberStats } from "@/lib/analytics";
import { GroupAnalyticsView } from "@/features/analytics/group-analytics-view";

const paise = (v: number | string) => Math.round(Number(v) * 100);

export default async function GroupAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getGroupDetail(id);
  if (!detail) notFound();
  const { group, members, expenses } = detail;

  const sym = symbolFor(await getUserCurrency());
  const grand = total(expenses); // paise
  const stats = memberStats(expenses);

  const people = members.map((m) => {
    const s = stats.get(m.id);
    return {
      name: m.contact.name,
      paid: (s?.paid ?? 0) / 100,
      share: (s?.share ?? 0) / 100,
      balance: (s?.net ?? 0) / 100,
    };
  });

  const categories = [...categoryTotals(expenses).entries()]
    .map(([name, v]) => ({ name, value: v / 100 }))
    .sort((a, b) => b.value - a.value);

  // Spend per calendar day → active days (avg) + highest day.
  const byDay = new Map<string, number>();
  for (const e of expenses) {
    const key = new Date(e.created_at).toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + paise(e.amount));
  }
  const activeDays = byDay.size || 1;
  let highestKey = "";
  let highestPaise = -1;
  for (const [key, amt] of byDay) {
    if (amt > highestPaise) {
      highestPaise = amt;
      highestKey = key;
    }
  }
  const highest =
    highestPaise >= 0
      ? {
          date: new Date(highestKey).toLocaleDateString("en-IN", { dateStyle: "medium" }),
          amount: highestPaise / 100,
        }
      : { date: "", amount: 0 };

  const data = {
    sym,
    totalSpent: grand / 100,
    avgDaily: grand / activeDays / 100,
    highestDay: highest,
    expenseCount: expenses.length,
    categories,
    members: people,
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <Link
        href={`/group/${group.id}`}
        className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> {group.name}
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{group.name} Analytics</h1>
      <p className="mt-1 mb-8 text-muted">Detailed breakdown of expenses and member contributions</p>

      {expenses.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          No expenses yet — add some to see the breakdown.
        </div>
      ) : (
        <GroupAnalyticsView data={data} />
      )}
    </main>
  );
}
