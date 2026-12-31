import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listGroups, groupExpenseTotals } from "@/server/db/groups";
import { getUserCurrency } from "@/server/db/profile";
import { GroupsBrowser } from "@/features/groups/groups-browser";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [groups, totals, currency] = await Promise.all([
    listGroups(),
    groupExpenseTotals(),
    getUserCurrency(),
  ]);
  const groupCards = groups.map((g) => ({
    id: g.id,
    name: g.name,
    total: totals.get(g.id) ?? 0,
    createdAt: g.created_at,
  }));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
              S
            </span>
            <span className="text-lg font-bold">SplitPals</span>
          </div>
          <Link href="/groups/new" className="btn-primary">
            Create group
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Your groups</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {user?.email ?? "unknown"}</p>
        </div>

        <GroupsBrowser groups={groupCards} currency={currency} />
      </main>
    </div>
  );
}
