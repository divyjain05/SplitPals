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
    <main className="mx-auto max-w-2xl p-6">
      <header className="mb-1 flex items-center justify-between">
        <h1 className="text-2xl font-bold">SplitPals</h1>
        <form action={signOut}>
          <button type="submit" className="text-sm text-gray-600 underline">
            Sign out
          </button>
        </form>
      </header>
      <p className="mb-6 text-sm text-gray-500">Signed in as {user?.email ?? "unknown"}</p>

      <div className="mb-8 flex gap-2">
        <Link
          href="/groups/new"
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Create group
        </Link>
        <Link
          href="/members"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
        >
          All Members
        </Link>
      </div>

      <h2 className="mb-2 text-lg font-semibold">Your groups</h2>
      {groups.length === 0 ? (
        <p className="text-gray-500">No groups yet. Create your first above.</p>
      ) : (
        <ul className="space-y-2">
          {groups.map((group) => (
            <li key={group.id} className="rounded-lg border border-gray-200 p-3">
              <Link href={`/group/${group.id}`} className="font-medium hover:underline">
                {group.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
