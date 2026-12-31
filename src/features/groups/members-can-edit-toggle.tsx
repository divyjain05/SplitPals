"use client";

import { useState, useTransition } from "react";
import { setMembersCanEdit } from "@/server/actions/groups";

export function MembersCanEditToggle({
  groupId,
  initial,
}: {
  groupId: string;
  initial: boolean;
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        className="accent-primary"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setOn(next);
          start(async () => {
            const res = await setMembersCanEdit(groupId, next);
            if (res?.error) setOn(!next); // revert if the server rejected it
          });
        }}
      />
      Let members add &amp; edit expenses
    </label>
  );
}
