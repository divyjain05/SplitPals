import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGroupDetail } from "@/server/db/groups";
import { MembersCanEditToggle } from "@/features/groups/members-can-edit-toggle";
import { ExpenseForm } from "@/features/expenses/expense-form";
import { ExpenseRow } from "@/features/expenses/expense-row";
import { DangerAction } from "@/components/ui/danger-action";
import { removeMember } from "@/server/actions/groups";
import { netBalances, settle } from "@/lib/balances";

function status(c: { email: string | null; linked_profile_id: string | null }) {
  if (c.linked_profile_id) return { label: "Active", cls: "bg-green-100 text-green-700" };
  if (c.email) return { label: "Invited", cls: "bg-amber-100 text-amber-700" };
  return { label: "Ghost", cls: "bg-gray-100 text-gray-600" };
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getGroupDetail(id);
  if (!detail) notFound();
  const { group, members, expenses, activity, isAdmin, canEdit } = detail;

  // Only for cosmetic bits (the "(you)" marker, default payer). Authorization
  // no longer depends on this call succeeding — isAdmin/canEdit come from the DB.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const myMembership = members.find((m) => !!user && m.contact.linked_profile_id === user.id);
  const defaultPayerId = myMembership?.id ?? members[0]?.id ?? "";
  const memberName = new Map(members.map((m) => [m.id, m.contact.name]));
  const memberOptions = members.map((m) => ({ id: m.id, name: m.contact.name }));

  const net = netBalances(expenses);
  const balanceLines = [...net.entries()]
    .map(([id, v]) => ({ id, v }))
    .filter((b) => b.v !== 0)
    .sort((a, b) => b.v - a.v);
  const transfers = settle(net);
  const name = (id: string) => memberName.get(id) ?? "—";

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
            <ExpenseForm
              groupId={group.id}
              members={memberOptions}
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
              <ExpenseRow
                key={e.id}
                groupId={group.id}
                members={memberOptions}
                canEdit={canEdit}
                payerName={memberName.get(e.paid_by_member_id) ?? "—"}
                expense={{
                  id: e.id,
                  description: e.description,
                  amount: Number(e.amount),
                  category: e.category,
                  paidByMemberId: e.paid_by_member_id,
                  splitMemberIds: e.expense_splits.map((s) => s.member_id),
                }}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-lg font-semibold">Balances</h2>
        {balanceLines.length === 0 ? (
          <p className="text-gray-500">Everyone&apos;s settled up.</p>
        ) : (
          <>
            <ul className="mb-4 space-y-1 text-sm">
              {balanceLines.map(({ id, v }) => (
                <li key={id}>
                  <span className="font-medium">{name(id)}</span>{" "}
                  {v > 0 ? (
                    <span className="text-green-700">is owed ₹{(v / 100).toFixed(2)}</span>
                  ) : (
                    <span className="text-red-600">owes ₹{(-v / 100).toFixed(2)}</span>
                  )}
                </li>
              ))}
            </ul>
            {transfers.length > 0 ? (
              <div>
                <h3 className="mb-1 text-sm font-semibold text-gray-600">Suggested settlements</h3>
                <ul className="space-y-1 text-sm">
                  {transfers.map((t) => (
                    <li key={`${t.from}-${t.to}`}>
                      {name(t.from)} → {name(t.to)}:{" "}
                      <span className="font-semibold">₹{t.amount.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-lg font-semibold">Activity</h2>
        {activity.length === 0 ? (
          <p className="text-gray-500">No activity yet.</p>
        ) : (
          <ul className="space-y-1">
            {activity.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-gray-700">{a.summary}</span>
                <time
                  dateTime={a.created_at}
                  className="shrink-0 text-xs text-gray-400"
                  suppressHydrationWarning
                >
                  {new Date(a.created_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

    </main>
  );
}
