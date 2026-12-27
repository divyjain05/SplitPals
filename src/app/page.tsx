import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";

// Temporary authenticated landing — proves the auth chain works (step 6).
// Becomes the real dashboard in a later step.
export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-2xl font-bold">SplitPals</h1>
      <p className="text-gray-600">Signed in as {user?.email ?? "unknown"}</p>
      <Link
        href="/members"
        className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
      >
        All Members
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-50"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
