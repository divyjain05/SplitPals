"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGroup } from "@/server/actions/groups";
import type { Contact } from "@/types/db";

type NewMember = { name: string; email: string };

export function CreateGroupForm({ contacts }: { contacts: Contact[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newMembers, setNewMembers] = useState<NewMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function updateNew(index: number, field: keyof NewMember, value: string) {
    setNewMembers((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  }

  function submit() {
    setError(null);
    if (!name.trim()) {
      setError("Group name is required.");
      return;
    }
    const cleanNew = newMembers
      .map((m) => ({ name: m.name.trim(), email: m.email.trim() }))
      .filter((m) => m.name);

    start(async () => {
      const result = await createGroup({
        name,
        memberContactIds: [...selected],
        newMembers: cleanNew,
      });
      if (result.error) setError(result.error);
      else router.push("/");
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="group-name" className="mb-1 block text-sm font-medium">
          Group name
        </label>
        <input
          id="group-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Goa Trip"
          className="w-full rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-black focus:outline-none"
        />
      </div>

      <section>
        <h2 className="mb-2 text-sm font-medium">From your directory</h2>
        {contacts.length === 0 ? (
          <p className="text-sm text-gray-500">
            No saved people yet — add some below, or in All Members.
          </p>
        ) : (
          <ul className="space-y-1">
            {contacts.map((c) => (
              <li key={c.id}>
                <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-2">
                  <input
                    type="checkbox"
                    checked={selected.has(c.id)}
                    onChange={() => toggle(c.id)}
                  />
                  <span className="font-medium">{c.name}</span>
                  <span className="text-sm text-gray-500">{c.email ?? "No email"}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Add someone new</h2>
        <p className="mb-2 text-xs text-gray-500">
          Anyone you add here is also saved to All Members for next time.
        </p>
        <ul className="space-y-2">
          {newMembers.map((m, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <input
                value={m.name}
                onChange={(e) => updateNew(i, "name", e.target.value)}
                placeholder="Name"
                className="min-w-28 flex-1 rounded border border-gray-300 p-2"
              />
              <input
                value={m.email}
                onChange={(e) => updateNew(i, "email", e.target.value)}
                type="email"
                placeholder="Email (optional)"
                className="min-w-28 flex-1 rounded border border-gray-300 p-2"
              />
              <button
                type="button"
                onClick={() => setNewMembers((prev) => prev.filter((_, idx) => idx !== i))}
                className="rounded border border-gray-300 px-2 py-2 text-sm"
                aria-label="Remove"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setNewMembers((prev) => [...prev, { name: "", email: "" }])}
          className="mt-2 rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
        >
          + Add person
        </button>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={pending}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create group"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
