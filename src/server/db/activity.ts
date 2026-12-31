import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export type LogInput = {
  groupId: string;
  actorProfileId: string | null;
  action: string; // created | updated | deleted
  entityType: string; // expense | member | group
  entityId?: string | null;
  summary: string; // human-readable, self-contained line
};

// flow.md step 16. One append-only breadcrumb per group, written inside each
// mutation. Best-effort: a failed log must never roll back the action that
// already succeeded, so it only warns. Server-generated id + no .select()
// avoids the RLS insert-returning trap (see memory: rls-insert-select-trap).
export async function logActivity(supabase: SupabaseClient, input: LogInput): Promise<void> {
  const { error } = await supabase.from("activity_logs").insert({
    id: randomUUID(),
    group_id: input.groupId,
    actor_profile_id: input.actorProfileId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    summary: input.summary,
  });
  if (error) console.warn("logActivity failed:", error.message);
}
