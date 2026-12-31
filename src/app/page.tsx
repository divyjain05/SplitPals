import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";
import { listGroups } from "@/server/db/groups";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const groups = await listGroups();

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
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="card p-10 text-center text-muted">
            No groups yet. Create your first one above.
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {groups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/group/${group.id}`}
                  className="card flex items-center gap-3 p-4 transition hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/30 text-base font-bold text-primary-dark">
                    {group.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{group.name}</span>
                    <span className="text-xs text-muted">Open group →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
