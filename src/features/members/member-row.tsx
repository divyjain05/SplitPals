"use client";

import { useState, useTransition } from "react";
import { updateContact, deleteContact } from "@/server/actions/members";
import type { Contact } from "@/types/db";

export function MemberRow({ contact }: { contact: Contact }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  function handleSave(formData: FormData) {
    setError(null);
    startSave(async () => {
      const result = await updateContact({}, formData);
      if (result.error) setError(result.error);
      else setEditing(false);
    });
  }

  if (editing) {
    return (
      <li className="rounded-lg border border-gray-200 p-3">
        <form action={handleSave} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={contact.id} />
          <div className="min-w-32 flex-1">
            <label htmlFor={`name-${contact.id}`} className="block text-xs text-gray-500">
              Name
            </label>
            <input
              id={`name-${contact.id}`}
              name="name"
              defaultValue={contact.name}
              required
              className="w-full rounded border border-gray-300 p-2"
            />
          </div>
          <div className="min-w-32 flex-1">
            <label htmlFor={`email-${contact.id}`} className="block text-xs text-gray-500">
              Email
            </label>
            <input
              id={`email-${contact.id}`}
              name="email"
              type="email"
              defaultValue={contact.email ?? ""}
              className="w-full rounded border border-gray-300 p-2"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing(false);
            }}
            className="rounded border border-gray-300 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          {error ? (
            <p role="alert" className="w-full text-sm text-red-600">
              {error}
            </p>
          ) : null}
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
      <div>
        <p className="font-medium">{contact.name}</p>
        <p className="text-sm text-gray-500">{contact.email ?? "No email"}</p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setEditing(true)}
          className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
        >
          Edit
        </button>
        <form action={deleteContact}>
          <input type="hidden" name="id" value={contact.id} />
          <button
            type="submit"
            className="rounded border border-red-200 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}
