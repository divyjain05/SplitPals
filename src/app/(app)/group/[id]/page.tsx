import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGroupDetail } from "@/server/db/groups";
import { MembersCanEditToggle } from "@/features/groups/members-can-edit-toggle";

function status(c: { email: string | null; linked_profile_id: string | null }) {
  if (c.linked_profile_id) return { label: "Active", cls: "bg-green-100 text-green-700" };
  if (c.email) return { label: "Invited", cls: "bg-amber-100 text-amber-700" };
  return { label: "Ghost", cls: "bg-gray-100 text-gray-600" };
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getGroupDetail(id);
  if (!detail) notFound();
  const { group, members } = detail;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAdmin = !!user && group.admin_id === user.id;

  return (
    <main className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/" className="text-sm text-gray-600 underline">
            ← All groups
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{group.name}</h1>
        </div>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">
          Members <span className="text-sm font-normal text-gray-500">({members.length})</span>
        </h2>
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {members.map((m) => {
            const s = status(m.contact);
            const isYou = !!user && m.contact.linked_profile_id === user.id;
            return (
              <li key={m.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <span className="font-medium">
                    {m.contact.name}
                    {isYou ? " (you)" : ""}
                  </span>
                  <span className="ml-2 text-sm text-gray-500">
                    {m.contact.email ?? "No email"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.role === "admin" ? (
                    <span className="rounded-full bg-black px-2 py-0.5 text-xs font-medium text-white">
                      Admin
                    </span>
                  ) : null}
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.cls}`}>
                    {s.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {isAdmin ? (
        <section className="mt-6 rounded-lg border border-gray-200 p-3">
          <h2 className="mb-2 text-sm font-semibold">Admin settings</h2>
          <MembersCanEditToggle groupId={group.id} initial={group.members_can_edit} />
        </section>
      ) : null}

      <p className="mt-8 text-sm text-gray-400">
        Expenses, balances, and the activity log arrive in the next steps.
      </p>
    </main>
  );
}
