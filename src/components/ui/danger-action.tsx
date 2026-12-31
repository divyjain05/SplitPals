"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// Confirm-then-run button for destructive actions. Takes an already-bound server
// action (e.g. deleteExpense.bind(null, id)); refreshes on success, shows the
// error inline on failure.
export function DangerAction({
  action,
  confirm,
  label,
  pendingLabel = "…",
}: {
  action: () => Promise<{ ok?: boolean; error?: string }>;
  confirm: string;
  label: string;
  pendingLabel?: string;
}) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(confirm)) return;
          setErr(null);
          start(async () => {
            const res = await action();
            if (res?.error) setErr(res.error);
            else router.refresh();
          });
        }}
        className="text-sm text-red-600 hover:underline disabled:opacity-50"
      >
        {pending ? pendingLabel : label}
      </button>
      {err ? <span className="max-w-48 text-right text-xs text-red-600">{err}</span> : null}
    </span>
  );
}
