-- SplitPals — link invited contacts on signup (flow.md step 11)
--
-- Extends the signup trigger: after mirroring the new auth user into profiles,
-- link every pending invite contact (across all owners) whose email matches the
-- new account. Pending group memberships then light up automatically — the
-- group_members rows already point at those contacts, and the is_group_member
-- RLS helper keys off contacts.linked_profile_id.
--
-- CREATE OR REPLACE keeps the existing on_auth_user_created trigger attached.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email
  );

  update public.contacts
  set linked_profile_id = new.id
  where linked_profile_id is null
    and lower(email) = lower(new.email);

  return new;
end;
$$;
