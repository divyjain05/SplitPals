import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Contact } from "@/types/db";

// The current user's People directory. RLS also restricts to the owner;
// the explicit owner filter keeps shared-via-group contacts out of the directory.
export async function listContacts(): Promise<Contact[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("contacts")
    .select("id, owner_id, name, email, linked_profile_id, created_at")
    .eq("owner_id", user.id)
    // Hide the user's own self-contact (auto-created when they make a group).
    .or(`linked_profile_id.is.null,linked_profile_id.neq.${user.id}`)
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as Contact[];
}

// flow.md step 9: resolve a member contact's status. If its email matches an
// existing account, link it (so that person can see the group and gets a "view"
// email); otherwise leave it unlinked — the invite token is already on the row
// (contacts.signup_token defaults to a UUID). Returns the linked profile id, or
// null when the contact is a ghost (no email) or an invite (no account yet).
export async function resolveContact(
  supabase: SupabaseClient,
  contactId: string,
): Promise<{ linkedProfileId: string | null }> {
  const { data } = await supabase
    .from("contacts")
    .select("email, linked_profile_id")
    .eq("id", contactId)
    .maybeSingle();
  const contact = data as { email: string | null; linked_profile_id: string | null } | null;
  if (!contact) return { linkedProfileId: null };
  if (contact.linked_profile_id) return { linkedProfileId: contact.linked_profile_id };
  if (!contact.email) return { linkedProfileId: null };

  // Matching an email to another user's profile is blocked by RLS by design;
  // use the service-role client for this one narrow read only.
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("id")
    .eq("email", contact.email)
    .maybeSingle();
  const profileId = (profile as { id: string } | null)?.id ?? null;
  if (!profileId) return { linkedProfileId: null };

  // Write back through the user's own client so RLS still applies (owner-update).
  await supabase.from("contacts").update({ linked_profile_id: profileId }).eq("id", contactId);
  return { linkedProfileId: profileId };
}
