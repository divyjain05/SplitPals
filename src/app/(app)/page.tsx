import Link from "next/link";
import { Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listGroups, groupExpenseTotals, listExpenseRows } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { GroupsBrowser } from "@/features/groups/groups-browser";
import { HeroCard } from "@/features/analytics/analytics-ui";
import { Logo } from "@/components/brand/logo";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [groups, totals, rows, currency] = await Promise.all([
    listGroups(),
    groupExpenseTotals(),
    listExpenseRows(),
    getUserCurrency(),
  ]);
  const groupCards = groups.map((g) => ({
    id: g.id,
    name: g.name,
    total: totals.get(g.id) ?? 0,
    createdAt: g.created_at,
  }));

  const sym = symbolFor(currency);
  const now = new Date();
  const monthPaise = rows.reduce((t, r) => {
    const d = new Date(r.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      ? t + Math.round(Number(r.amount) * 100)
      : t;
  }, 0);
  const monthTotal =
    sym + (monthPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2">
            <Logo className="h-10 w-10" />
            <span className="text-2xl font-bold">SplitPals</span>
          </div>
          <Link href="/groups/new" className="btn-primary">
            Create group
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-8">
          <HeroCard
            label="Total spending this month"
            value={monthTotal}
            hint={now.toLocaleString("en-IN", { month: "long", year: "numeric" })}
            icon={<Wallet className="h-6 w-6" />}
          />
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold">Your groups</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {user?.email ?? "unknown"}</p>
        </div>

        <GroupsBrowser groups={groupCards} currency={currency} />
      </main>
    </div>
  );
}
