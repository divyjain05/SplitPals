import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGroupDetail } from "@/server/db/groups";
import { MembersCanEditToggle } from "@/features/groups/members-can-edit-toggle";
import { AddExpenseForm } from "@/features/expenses/add-expense-form";
import { DangerAction } from "@/components/ui/danger-action";
import { removeMember } from "@/server/actions/groups";
import { deleteExpense } from "@/server/actions/expenses";

function status(c: { email: string | null; linked_profile_id: string | null }) {
  if (c.linked_profile_id) return { label: "Active", cls: "bg-green-100 text-green-700" };
  if (c.email) return { label: "Invited", cls: "bg-amber-100 text-amber-700" };
  return { label: "Ghost", cls: "bg-gray-100 text-gray-600" };
}

// ponytail: single currency (INR) per flow.md; revisit if multi-currency lands.
const money = (v: string | number) => "₹" + Number(v).toFixed(2);

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getGroupDetail(id);
  if (!detail) notFound();
  const { group, members, expenses, isAdmin, canEdit } = detail;

  // Only for cosmetic bits (the "(you)" marker, default payer). Authorization
  // no longer depends on this call succeeding — isAdmin/canEdit come from the DB.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const myMembership = members.find((m) => !!user && m.contact.linked_profile_id === user.id);
  const defaultPayerId = myMembership?.id ?? members[0]?.id ?? "";
  const memberName = new Map(members.map((m) => [m.id, m.contact.name]));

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
                  {isAdmin && m.role !== "admin" ? (
                    <DangerAction
                      action={removeMember.bind(null, m.id)}
                      confirm={`Remove ${m.contact.name} from this group?`}
                      label="Remove"
                      pendingLabel="Removing…"
                    />
                  ) : null}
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

      <section className="mt-8">
        <h2 className="mb-2 text-lg font-semibold">
          Expenses <span className="text-sm font-normal text-gray-500">({expenses.length})</span>
        </h2>

        {canEdit ? (
          <div className="mb-4">
            <AddExpenseForm
              groupId={group.id}
              members={members.map((m) => ({ id: m.id, name: m.contact.name }))}
              defaultPayerId={defaultPayerId}
            />
          </div>
        ) : (
          <p className="mb-4 text-sm text-gray-500">Only editors can add expenses in this group.</p>
        )}

        {expenses.length === 0 ? (
          <p className="text-gray-500">No expenses yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {expenses.map((e) => (
              <li key={e.id} className="p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{e.description}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold">{money(e.amount)}</span>
                    {canEdit ? (
                      <DangerAction
                        action={deleteExpense.bind(null, e.id)}
                        confirm={`Delete "${e.description}"?`}
                        label="Delete"
                        pendingLabel="Deleting…"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  {e.category} · paid by {memberName.get(e.paid_by_member_id) ?? "—"} · split among{" "}
                  {e.expense_splits.length}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-8 text-sm text-gray-400">
        Balances and the activity log arrive in the next steps.
      </p>
    </main>
  );
}
