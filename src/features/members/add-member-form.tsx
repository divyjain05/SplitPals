"use client";

import { useActionState, useEffect, useRef } from "react";
import { addContact, type FormState } from "@/server/actions/members";

const initial: FormState = {};

export function AddMemberForm() {
  const [state, formAction, pending] = useActionState(addContact, initial);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the inputs after a successful add so the next person can be entered.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 p-4"
    >
      <div className="min-w-32 flex-1">
        <label htmlFor="name" className="block text-xs text-gray-500">
          Name *
        </label>
        <input
          id="name"
          name="name"
          required
          className="w-full rounded border border-gray-300 p-2 focus:ring-2 focus:ring-black focus:outline-none"
        />
      </div>
      <div className="min-w-32 flex-1">
        <label htmlFor="email" className="block text-xs text-gray-500">
          Email (optional)
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="w-full rounded border border-gray-300 p-2 focus:ring-2 focus:ring-black focus:outline-none"
        />
      </div>
      {/* Disabled while pending — guards against the double-click duplicate. */}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
      >
        {pending ? "Adding…" : "Add person"}
      </button>
      {state.error ? (
        <p role="alert" className="w-full text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
