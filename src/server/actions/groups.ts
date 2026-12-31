"use server";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendGroupAddEmail } from "@/lib/email";
import { resolveContact } from "@/server/db/contacts";
import { logActivity } from "@/server/db/activity";

export type CreateGroupInput = {
  name: string;
  memberContactIds: string[];
  newMembers: { name: string; email: string }[];
};

export type CreateGroupResult = { ok?: boolean; error?: string; groupId?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createGroup(input: CreateGroupInput): Promise<CreateGroupResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  const name = input.name?.trim();
  if (!name) return { error: "Group name is required." };

  // 1. Keep only picked contacts that the user actually owns (don't trust the
  //    client — a POST could reference someone else's contact).
  const picked = Array.from(new Set(input.memberContactIds ?? []));
  const memberContactIds: string[] = [];
  if (picked.length) {
    const { data: owned } = await supabase
      .from("contacts")
      .select("id")
      .eq("owner_id", user.id)
      .in("id", picked);
    for (const row of (owned ?? []) as { id: string }[]) memberContactIds.push(row.id);
  }

  // 2. Resolve newly typed members to contacts (reuse by email, else create).
  for (const raw of input.newMembers ?? []) {
    const mName = raw.name?.trim();
    const mEmail = raw.email?.trim().toLowerCase() || null;
    if (!mName) continue; // blank row
    if (mEmail && !EMAIL_RE.test(mEmail)) return { error: `Invalid email for "${mName}".` };

    let contactId: string | null = null;
    if (mEmail) {
      const { data: existing } = await supabase
        .from("contacts")
        .select("id")
        .eq("owner_id", user.id)
        .eq("email", mEmail)
        .maybeSingle();
      contactId = (existing as { id: string } | null)?.id ?? null;
    }
    if (!contactId) {
      // Generate the id ourselves instead of .select()-ing it back: `.insert().select()`
      // makes Postgres run the SELECT policy against the not-yet-visible new row, which
      // fails with a misleading "new row violates row-level security policy" (42501).
      const id = randomUUID();
      const { error } = await supabase
        .from("contacts")
        .insert({ id, owner_id: user.id, name: mName, email: mEmail });
      if (error) return { error: error.message };
      contactId = id;
    }
    memberContactIds.push(contactId);
  }

  // 3. Create the group.
  const groupId = randomUUID();
  const { error: groupErr } = await supabase
    .from("groups")
    .insert({ id: groupId, name, admin_id: user.id });
  if (groupErr) return { error: groupErr.message };

  // 4. Admin joins as a member via their self-contact; the rest join as members.
  const selfContactId = await getOrCreateSelfContact(supabase, user.id, user.email ?? "");
  const rows = [
    { group_id: groupId, contact_id: selfContactId, role: "admin", can_edit: true },
    ...Array.from(new Set(memberContactIds))
      .filter((id) => id !== selfContactId)
      .map((id) => ({ group_id: groupId, contact_id: id, role: "member", can_edit: false })),
  ];
  const { error: memberErr } = await supabase.from("group_members").insert(rows);
  if (memberErr) return { error: memberErr.message };

  await logActivity(supabase, {
    groupId,
    actorProfileId: user.id,
    action: "created",
    entityType: "group",
    entityId: groupId,
    summary: `Created group "${name}"`,
  });

  // 5. Resolve each member (step 9) then email them (step 10). Best-effort —
  //    the group already exists; the self-contact is already linked and skipped.
  const memberIds = [...new Set(memberContactIds)].filter((id) => id !== selfContactId);
  await Promise.all(memberIds.map((id) => resolveContact(supabase, id)));

  const { data: toNotify } = await supabase
    .from("contacts")
    .select("id, name, email, signup_token, linked_profile_id")
    .in("id", memberIds.length ? memberIds : ["00000000-0000-0000-0000-000000000000"]);
  await Promise.all(
    (
      (toNotify ?? []) as {
        id: string;
        name: string;
        email: string | null;
        signup_token: string;
        linked_profile_id: string | null;
      }[]
    )
      .filter((c) => c.email)
      .map((c) =>
        sendGroupAddEmail({
          to: c.email!,
          name: c.name,
          groupName: name,
          groupId,
          linked: !!c.linked_profile_id,
          signupToken: c.signup_token,
        }),
      ),
  );

  revalidatePath("/");
  return { ok: true, groupId };
}

// flow.md step 13: admin-only toggle that lets non-admin members add/edit
// expenses. RLS (groups_update -> is_group_admin) is the hard guard; the
// explicit admin check here just turns a silent no-op into a clear message.
export async function setMembersCanEdit(
  groupId: string,
  value: boolean,
): Promise<{ ok?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  const { data: group } = await supabase
    .from("groups")
    .select("admin_id")
    .eq("id", groupId)
    .maybeSingle();
  if (!group || (group as { admin_id: string }).admin_id !== user.id) {
    return { error: "Only the group admin can change this." };
  }

  const { error } = await supabase
    .from("groups")
    .update({ members_can_edit: value })
    .eq("id", groupId);
  if (error) return { error: error.message };

  await logActivity(supabase, {
    groupId,
    actorProfileId: user.id,
    action: "updated",
    entityType: "group",
    entityId: groupId,
    summary: `Members can ${value ? "now" : "no longer"} add expenses`,
  });

  revalidatePath(`/group/${groupId}`);
  return { ok: true };
}

// flow.md step 15: admin removes a member from a group. The contact row is left
// untouched — it stays in the owner's directory for reuse. The group + role are
// read server-side so a forged id can't target another group. RLS
// (group_members_delete -> is_group_admin) is the hard guard.
export async function removeMember(
  groupMemberId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You are not signed in." };

  const { data: gm } = await supabase
    .from("group_members")
    .select("group_id, role, contact:contacts(name)")
    .eq("id", groupMemberId)
    .maybeSingle();
  if (!gm) return { error: "Member not found." };
  const member = gm as unknown as { group_id: string; role: string; contact: { name: string } | null };
  if (member.role === "admin") return { error: "The group admin can't be removed." };

  const { data: group } = await supabase
    .from("groups")
    .select("admin_id")
    .eq("id", member.group_id)
    .maybeSingle();
  if (!group || (group as { admin_id: string }).admin_id !== user.id) {
    return { error: "Only the group admin can remove members." };
  }

  const { error } = await supabase.from("group_members").delete().eq("id", groupMemberId);
  if (error) {
    // FK restrict: they're the payer of, or in a split on, an existing expense.
    if (error.code === "23503") {
      return { error: "Remove or reassign their expenses first, then remove them." };
    }
    return { error: error.message };
  }

  await logActivity(supabase, {
    groupId: member.group_id,
    actorProfileId: user.id,
    action: "deleted",
    entityType: "member",
    summary: `Removed ${member.contact?.name ?? "a member"}`,
  });

  revalidatePath(`/group/${member.group_id}`);
  return { ok: true };
}

export async function deleteGroup(groupId: string): Promise<{ ok?: boolean; error?: string }> {
  const supabase = await createClient();

  // Admin-only. Gate here with the reliable RPC (auth.uid() from the token) so a
  // non-admin editor can't wipe expenses via this action — RLS would block the
  // group delete but still let can_edit members delete the expenses below.
  const { data: isAdmin, error: adminErr } = await supabase.rpc("is_group_admin", { gid: groupId });
  if (adminErr) return { error: adminErr.message };
  if (!isAdmin) return { error: "Only the group admin can delete this group." };

  // Delete expenses first (cascades splits). Doing it before the group avoids the
  // expenses.paid_by_member_id → group_members ON DELETE RESTRICT firing mid-cascade.
  const { error: exErr } = await supabase.from("expenses").delete().eq("group_id", groupId);
  if (exErr) return { error: exErr.message };

  // Group delete cascades group_members + activity_logs.
  const { error } = await supabase.from("groups").delete().eq("id", groupId);
  if (error) return { error: error.message };

  revalidatePath("/");
  return { ok: true };
}

// ponytail: steps 3+4 aren't one transaction — a failure after the group insert
// leaves an empty group the admin can delete. Wrap in a Postgres RPC only if
// partial creation becomes a real problem.

async function getOrCreateSelfContact(
  supabase: SupabaseClient,
  userId: string,
  email: string,
): Promise<string> {
  const { data: existing } = await supabase
    .from("contacts")
    .select("id")
    .eq("owner_id", userId)
    .eq("linked_profile_id", userId)
    .maybeSingle();
  if (existing) return (existing as { id: string }).id;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", userId)
    .single();

  const id = randomUUID();
  const { error } = await supabase.from("contacts").insert({
    id,
    owner_id: userId,
    name: (profile as { name: string } | null)?.name ?? "You",
    email: email || null,
    linked_profile_id: userId,
  });

  if (error) {
    // They already have a contact with their own email — reuse it as self.
    if (error.code === "23505" && email) {
      const { data: byEmail } = await supabase
        .from("contacts")
        .select("id")
        .eq("owner_id", userId)
        .eq("email", email)
        .maybeSingle();
      if (byEmail) return (byEmail as { id: string }).id;
    }
    throw new Error(error.message);
  }
  return id;
}
