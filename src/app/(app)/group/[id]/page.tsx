import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGroupDetail } from "@/server/db/groups";
import { MembersCanEditToggle } from "@/features/groups/members-can-edit-toggle";
import { ExpenseForm } from "@/features/expenses/expense-form";
import { ExpenseRow } from "@/features/expenses/expense-row";
import { SettlementsList } from "@/features/groups/settlements-list";
import { DeleteGroupButton } from "@/features/groups/delete-group-button";
import { DangerAction } from "@/components/ui/danger-action";
import { removeMember } from "@/server/actions/groups";
import { getUserPrefs } from "@/server/db/profile";
import { symbolFor } from "@/lib/currency";
import { netBalances, settle } from "@/lib/balances";

function status(c: { email: string | null; linked_profile_id: string | null }) {
  if (c.linked_profile_id) return { label: "Active", cls: "bg-accent/40 text-primary-dark" };
  if (c.email) return { label: "Invited", cls: "bg-amber-100 text-amber-700" };
  return { label: "Ghost", cls: "bg-canvas text-muted" };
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
  const { currency, timezone } = await getUserPrefs();
  const sym = symbolFor(currency);

  // Distribution table: one share column per member, plus paid/share totals.
  const memberCols = members.map((m) => ({ id: m.id, name: m.contact.name }));
  const paidBy = new Map<string, number>();
  const shareBy = new Map<string, number>();
  for (const e of expenses) {
    paidBy.set(e.paid_by_member_id, (paidBy.get(e.paid_by_member_id) ?? 0) + Number(e.amount));
    for (const s of e.expense_splits)
      shareBy.set(s.member_id, (shareBy.get(s.member_id) ?? 0) + Number(s.share_amount));
  }
  const grandTotal = expenses.reduce((a, e) => a + Number(e.amount), 0);
  // Whole amounts show no decimals, fractional show 2 (e.g. ₹2,538 and ₹277.50).
  const fmt = (n: number) =>
    sym +
    n.toLocaleString("en-IN", {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    });

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-6">
        <Link href="/" className="text-sm text-muted transition hover:text-ink">
          ← All groups
        </Link>
        <div className="mt-2 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{group.name}</h1>
          <Link href={`/group/${group.id}/analytics`} className="btn-ghost shrink-0">
            Analytics
          </Link>
        </div>
      </div>

      <section className="card mb-6 p-5">
        <h2 className="mb-3 text-base font-semibold">
          Members <span className="font-normal text-muted">({members.length})</span>
        </h2>
        <ul className="divide-y divide-line">
          {members.map((m) => {
            const s = status(m.contact);
            const isYou = !!user && m.contact.linked_profile_id === user.id;
            return (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/30 text-sm font-semibold text-primary-dark">
                    {m.contact.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {m.contact.name}
                      {isYou ? <span className="text-muted"> (you)</span> : ""}
                    </div>
                    <div className="truncate text-sm text-muted">{m.contact.email ?? "No email"}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.role === "admin" ? (
                    <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-white">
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
        <section className="card mb-6 p-5">
          <h2 className="mb-2 text-base font-semibold">Admin settings</h2>
          <MembersCanEditToggle groupId={group.id} initial={group.members_can_edit} />
        </section>
      ) : null}

      <section className="mb-6">
        <h2 className="mb-3 text-base font-semibold">
          Expenses <span className="font-normal text-muted">({expenses.length})</span>
        </h2>

        {canEdit ? (
          <div className="mb-4">
            <ExpenseForm
              groupId={group.id}
              members={memberOptions}
              defaultPayerId={defaultPayerId}
              currency={currency}
            />
          </div>
        ) : (
          <p className="mb-4 text-sm text-muted">Only editors can add expenses in this group.</p>
        )}

        {expenses.length === 0 ? (
          <div className="card p-6 text-center text-muted">No expenses yet.</div>
        ) : (
          <ul className="card divide-y divide-line px-4">
            {expenses.map((e) => (
              <ExpenseRow
                key={e.id}
                groupId={group.id}
                members={memberOptions}
                canEdit={canEdit}
                currency={currency}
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

      <section className="card mb-6 p-5">
        <h2 className="mb-3 text-base font-semibold">Balances</h2>
        {balanceLines.length === 0 ? (
          <p className="text-muted">Everyone&apos;s settled up.</p>
        ) : (
          <>
            <ul className="mb-4 space-y-1.5 text-sm">
              {balanceLines.map(({ id, v }) => (
                <li key={id}>
                  <span className="font-medium">{name(id)}</span>{" "}
                  {v > 0 ? (
                    <span className="font-medium text-primary-dark">
                      is owed {sym}
                      {(v / 100).toFixed(2)}
                    </span>
                  ) : (
                    <span className="font-medium text-red-600">
                      owes {sym}
                      {(-v / 100).toFixed(2)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {transfers.length > 0 ? (
              <div className="border-t border-line pt-3">
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  Suggested settlements
                </h3>
                <SettlementsList
                  sym={sym}
                  settlements={transfers.map((t) => ({
                    key: `${t.from}-${t.to}`,
                    from: name(t.from),
                    to: name(t.to),
                    amount: t.amount,
                  }))}
                />
              </div>
            ) : null}
          </>
        )}
      </section>

      {expenses.length > 0 ? (
        <details className="card mb-6 p-5">
          <summary className="cursor-pointer text-base font-semibold marker:text-muted">
            How it&apos;s distributed
            <span className="ml-2 text-xs font-normal text-muted">
              ({expenses.length} expense{expenses.length === 1 ? "" : "s"})
            </span>
          </summary>
          <p className="mt-1 mb-3 text-xs text-muted">Each member&apos;s share of every expense.</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                  <th className="py-2 pr-3 text-left font-medium">Expense</th>
                  <th className="py-2 pr-3 text-left font-medium">Paid by</th>
                  <th className="py-2 pl-3 text-right font-medium">Total</th>
                  {memberCols.map((m) => (
                    <th key={m.id} className="py-2 pl-3 text-right font-medium">
                      {m.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => {
                  const share = new Map(
                    e.expense_splits.map((s) => [s.member_id, Number(s.share_amount)]),
                  );
                  return (
                    <tr key={e.id} className="border-b border-line/60">
                      <td className="py-2 pr-3 font-medium">{e.description}</td>
                      <td className="py-2 pr-3 text-muted">{name(e.paid_by_member_id)}</td>
                      <td className="py-2 pl-3 text-right font-semibold">{fmt(Number(e.amount))}</td>
                      {memberCols.map((m) => (
                        <td
                          key={m.id}
                          className={`py-2 pl-3 text-right ${share.get(m.id) ? "" : "text-muted/50"}`}
                        >
                          {fmt(share.get(m.id) ?? 0)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="text-xs">
                <tr className="border-t-2 border-line font-semibold">
                  <td className="pt-2.5 pr-3 text-left tracking-wide text-muted uppercase" colSpan={2}>
                    Paid
                  </td>
                  <td className="pt-2.5 pl-3 text-right">{fmt(grandTotal)}</td>
                  {memberCols.map((m) => (
                    <td key={m.id} className="pt-2.5 pl-3 text-right">
                      {fmt(paidBy.get(m.id) ?? 0)}
                    </td>
                  ))}
                </tr>
                <tr className="font-semibold">
                  <td className="pt-1 pr-3 text-left tracking-wide text-muted uppercase" colSpan={2}>
                    Total share
                  </td>
                  <td className="pt-1 pl-3 text-right">{fmt(grandTotal)}</td>
                  {memberCols.map((m) => (
                    <td key={m.id} className="pt-1 pl-3 text-right">
                      {fmt(shareBy.get(m.id) ?? 0)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </details>
      ) : null}

      <section className="card p-5">
        <h2 className="mb-3 text-base font-semibold">Activity</h2>
        {activity.length === 0 ? (
          <p className="text-muted">No activity yet.</p>
        ) : (
          <ul className="space-y-2">
            {activity.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span>{a.summary}</span>
                <time
                  dateTime={a.created_at}
                  className="shrink-0 text-xs text-muted"
                  suppressHydrationWarning
                >
                  {new Date(a.created_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: timezone,
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdmin ? (
        <section className="mt-6 rounded-xl border border-red-200 bg-red-50/50 p-5">
          <h2 className="text-base font-semibold text-red-700">Danger zone</h2>
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Delete this group and all of its expenses. This can&apos;t be undone.
            </p>
            <DeleteGroupButton groupId={group.id} groupName={group.name} />
          </div>
        </section>
      ) : null}
    </main>
  );
}
