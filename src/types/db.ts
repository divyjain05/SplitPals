// Shared database row types.
// ponytail: hand-written for now; generate with `supabase gen types typescript`
// once the schema stabilizes, then delete these.

export type Contact = {
  id: string;
  owner_id: string;
  name: string;
  email: string | null;
  linked_profile_id: string | null;
  created_at: string;
};

export type Group = {
  id: string;
  name: string;
  admin_id: string;
  members_can_edit: boolean;
  created_at: string;
};
