"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/server/actions/profile";
import { CURRENCIES, COUNTRIES } from "@/lib/locale-options";

const initial: ProfileState = {};

export function ProfileForm({
  initialName,
  currency,
  country,
  timezone,
  timezones,
}: {
  initialName: string;
  currency: string;
  country: string;
  timezone: string;
  timezones: string[];
}) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">
          Display name
        </label>
        <input id="name" name="name" defaultValue={initialName} required className="field" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="currency" className="label">
            Currency
          </label>
          <select id="currency" name="currency" defaultValue={currency} className="field">
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="country" className="label">
            Country
          </label>
          <select id="country" name="country" defaultValue={country} className="field">
            <option value="">—</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="timezone" className="label">
          Time zone
        </label>
        <select id="timezone" name="timezone" defaultValue={timezone} className="field">
          <option value="">—</option>
          {timezones.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-sm text-primary-dark">Saved.</p> : null}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
