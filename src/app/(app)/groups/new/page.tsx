import Link from "next/link";
import { listContacts } from "@/server/db/contacts";
import { CreateGroupForm } from "@/features/groups/create-group-form";

export default async function NewGroupPage() {
  const contacts = await listContacts();

  return (
    <main className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Create a group</h1>
        <Link href="/" className="text-sm text-gray-600 underline">
          Home
        </Link>
      </div>
      <CreateGroupForm contacts={contacts} />
    </main>
  );
}
