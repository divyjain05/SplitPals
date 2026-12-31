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
      <li className="card p-3">
        <form action={handleSave} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={contact.id} />
          <div className="min-w-32 flex-1">
            <label htmlFor={`name-${contact.id}`} className="mb-1 block text-xs font-medium text-muted">
              Name
            </label>
            <input
              id={`name-${contact.id}`}
              name="name"
              defaultValue={contact.name}
              required
              className="field"
            />
          </div>
          <div className="min-w-32 flex-1">
            <label htmlFor={`email-${contact.id}`} className="mb-1 block text-xs font-medium text-muted">
              Email
            </label>
            <input
              id={`email-${contact.id}`}
              name="email"
              type="email"
              defaultValue={contact.email ?? ""}
              className="field"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing(false);
            }}
            className="btn-ghost"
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
    <li className="card flex items-center justify-between gap-3 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/30 text-sm font-semibold text-primary-dark">
          {contact.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium">{contact.name}</p>
          <p className="truncate text-sm text-muted">{contact.email ?? "No email"}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          onClick={() => setEditing(true)}
          className="rounded-lg border border-line px-3 py-1 text-sm transition hover:bg-canvas"
        >
          Edit
        </button>
        <form action={deleteContact}>
          <input type="hidden" name="id" value={contact.id} />
          <button
            type="submit"
            className="rounded-lg border border-red-200 px-3 py-1 text-sm text-red-600 transition hover:bg-red-50"
          >
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}
