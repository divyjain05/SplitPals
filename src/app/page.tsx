import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";
import { listGroups, groupExpenseTotals } from "@/server/db/groups";
import { GroupsBrowser } from "@/features/groups/groups-browser";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [groups, totals] = await Promise.all([listGroups(), groupExpenseTotals()]);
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
          <form action={signOut}>
            <button type="submit" className="text-sm text-muted transition hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Your groups</h1>
            <p className="mt-1 text-sm text-muted">Signed in as {user?.email ?? "unknown"}</p>
          </div>
          <div className="flex gap-2">
            <Link href="/groups/new" className="btn-primary">
              Create group
            </Link>
            <Link href="/members" className="btn-ghost">
              All members
            </Link>
            <Link href="/analytics" className="btn-ghost">
              Analytics
            </Link>
          </div>
        </div>

        <GroupsBrowser groups={groupCards} />
      </main>
    </div>
  );
}
