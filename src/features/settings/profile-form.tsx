"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/server/actions/profile";

const initial: ProfileState = {};

export function ProfileForm({ initialName }: { initialName: string }) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="name" className="label">
          Display name
        </label>
        <input id="name" name="name" defaultValue={initialName} required className="field" />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-sm text-primary-dark">Saved.</p> : null}
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
