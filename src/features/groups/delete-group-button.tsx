"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteGroup } from "@/server/actions/groups";

// Asks twice: an inline "are you sure" panel, then a final confirm dialog.
export function DeleteGroupButton({ groupId, groupName }: { groupId: string; groupName: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = () => {
    // Second ask.
    if (!window.confirm(`Permanently delete “${groupName}” and all its expenses? This cannot be undone.`))
      return;
    setErr(null);
    start(async () => {
      const res = await deleteGroup(groupId);
      if (res?.error) {
        setErr(res.error);
        setConfirming(false);
      } else {
        router.replace("/");
      }
    });
  };

  // First ask.
  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="shrink-0 text-sm font-medium text-red-600 hover:underline"
      >
        Delete group
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="text-sm text-muted hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="rounded-md bg-red-600 px-3 py-1 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          {pending ? "Deleting…" : "Yes, delete"}
        </button>
      </div>
      {err ? <span className="text-right text-xs text-red-600">{err}</span> : null}
    </div>
  );
}
