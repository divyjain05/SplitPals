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
      className="card flex flex-wrap items-end gap-2 p-4"
    >
      <div className="min-w-32 flex-1">
        <label htmlFor="name" className="mb-1 block text-xs font-medium text-muted">
          Name *
        </label>
        <input id="name" name="name" required className="field" />
      </div>
      <div className="min-w-32 flex-1">
        <label htmlFor="email" className="mb-1 block text-xs font-medium text-muted">
          Email (optional)
        </label>
        <input id="email" name="email" type="email" className="field" />
      </div>
      {/* Disabled while pending — guards against the double-click duplicate. */}
      <button type="submit" disabled={pending} className="btn-primary">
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
