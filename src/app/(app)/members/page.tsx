import Link from "next/link";
import { listContacts } from "@/server/db/contacts";
import { AddMemberForm } from "@/features/members/add-member-form";
import { MemberRow } from "@/features/members/member-row";

export default async function MembersPage() {
  const contacts = await listContacts();

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold">All Members</h1>
        <Link href="/" className="text-sm text-muted transition hover:text-ink">
          Home
        </Link>
      </div>
      <p className="mb-4 text-sm text-muted">
        Everyone you add here is saved for reuse across all your groups.
      </p>

      <AddMemberForm />

      {contacts.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-muted">No people yet. Add your first above.</div>
      ) : (
        <ul className="mt-6 space-y-2">
          {contacts.map((contact) => (
            <MemberRow key={contact.id} contact={contact} />
          ))}
        </ul>
      )}
    </main>
  );
}
