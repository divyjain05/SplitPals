"use client";

import { useActionState, useState } from "react";
import { updateProfile, type ProfileState } from "@/server/actions/profile";
import {
  CURRENCIES,
  COUNTRIES,
  COUNTRY_TZ,
  DEFAULT_COUNTRY,
  DEFAULT_TIMEZONE,
} from "@/lib/locale-options";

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
  const [countrySel, setCountrySel] = useState(country || DEFAULT_COUNTRY);
  const [tzSel, setTzSel] = useState(timezone || DEFAULT_TIMEZONE);

  // Runtime ICU may spell a zone differently than our defaults (e.g. this Node
  // lists Asia/Calcutta, our default is Asia/Kolkata — both valid). Always keep
  // the selected value as an option so the <select> never renders blank.
  const tzOptions = timezones.includes(tzSel) ? timezones : [tzSel, ...timezones];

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
          <select id="currency" name="currency" defaultValue={currency || "INR"} className="field">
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
          <select
            id="country"
            name="country"
            value={countrySel}
            onChange={(e) => {
              const next = e.target.value;
              setCountrySel(next);
              // Snap the time zone to the country's zone (user can still override).
              const tz = COUNTRY_TZ[next];
              if (tz) setTzSel(tz);
            }}
            className="field"
          >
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
          Time zone <span className="font-normal text-muted">(used in dates)</span>
        </label>
        <select
          id="timezone"
          name="timezone"
          value={tzSel}
          onChange={(e) => setTzSel(e.target.value)}
          className="field"
        >
          {tzOptions.map((tz) => (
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
