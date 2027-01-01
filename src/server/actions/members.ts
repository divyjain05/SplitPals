"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolveContact } from "@/server/db/contacts";
import { sendGroupAddEmail } from "@/lib/email";

export type FormState = { ok?: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parse(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim();
  const email = emailRaw === "" ? null : emailRaw.toLowerCase();
  return { name, email };
}

// Every action re-verifies the user: Server Actions are reachable by direct
// POST, not just through the UI (Next.js docs). RLS is the backstop.
async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function addContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "You are not signed in." };

  const { name, email } = parse(formData);
  if (!name) return { error: "Name is required." };
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const { error } = await supabase.from("contacts").insert({ owner_id: user.id, name, email });
  if (error) {
    if (error.code === "23505") return { error: "You already have someone with that email." };
    return { error: error.message };
  }

  revalidatePath("/members");
  return { ok: true };
}

export async function updateContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "You are not signed in." };

  const id = String(formData.get("id") ?? "");
  const { name, email } = parse(formData);
  if (!id) return { error: "Missing contact id." };
  if (!name) return { error: "Name is required." };
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  // Remember the old email so we only notify when one is newly added or changed,
  // not on every name tweak.
  const { data: before } = await supabase
    .from("contacts")
    .select("email")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  const oldEmail = (before as { email: string | null } | null)?.email ?? null;

  const { error } = await supabase
    .from("contacts")
    .update({ name, email })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) {
    if (error.code === "23505") return { error: "You already have someone with that email." };
    return { error: error.message };
  }

  // createGroup only emails members who already had an email at creation time.
  // If an email is attached (or changed) here, notify every group this person is
  // already in — otherwise adding their email later sends nothing. Best-effort.
  if (email && email !== oldEmail) {
    await notifyExistingGroups(supabase, id, name, email);
  }

  revalidatePath("/members");
  return { ok: true };
}

// Email a contact about every group they're already a member of. Used when an
// email is added to an existing (previously ghost) member.
async function notifyExistingGroups(
  supabase: Awaited<ReturnType<typeof createClient>>,
  contactId: string,
  name: string,
  email: string,
): Promise<void> {
  // Link to an existing account if this email matches one (sets linked_profile_id
  // so the email says "view" instead of "sign up").
  const { linkedProfileId } = await resolveContact(supabase, contactId);

  const { data: c } = await supabase
    .from("contacts")
    .select("signup_token")
    .eq("id", contactId)
    .maybeSingle();
  const signupToken = (c as { signup_token: string } | null)?.signup_token;
  if (!signupToken) return;

  // RLS: the owner is the admin of any group their contact is in, so is_group_admin
  // lets them read these memberships and group names.
  const { data: memberships } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("contact_id", contactId);
  const groupIds = ((memberships ?? []) as { group_id: string }[]).map((m) => m.group_id);
  if (!groupIds.length) return;

  const { data: groupRows } = await supabase.from("groups").select("id, name").in("id", groupIds);
  const groups = (groupRows ?? []) as { id: string; name: string }[];

  await Promise.all(
    groups.map((g) =>
      sendGroupAddEmail({
        to: email,
        name,
        groupName: g.name,
        groupId: g.id,
        linked: !!linkedProfileId,
        signupToken,
      }),
    ),
  );
}

export async function deleteContact(formData: FormData): Promise<void> {
  const { supabase, user } = await requireUser();
  if (!user) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase.from("contacts").delete().eq("id", id).eq("owner_id", user.id);
  revalidatePath("/members");
}
