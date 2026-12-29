-- Fix: a SELECT policy that re-queries its own table breaks `.insert().select()`
-- (INSERT ... RETURNING). During the insert the new row isn't yet visible to the
-- policy's sub-query, so the owner check returns false and Postgres raises
-- 42501 "new row violates row-level security policy".
--
-- Fix: check the row's own columns directly for the owner/admin case; only use a
-- function for the cross-table (group membership) case, which never re-queries
-- the table being inserted.

drop policy if exists contacts_select on contacts;
create policy contacts_select on contacts
  for select to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1
      from public.group_members gm
      where gm.contact_id = id and public.is_group_member(gm.group_id)
    )
  );

drop policy if exists groups_select on groups;
create policy groups_select on groups
  for select to authenticated
  using (
    admin_id = auth.uid()
    or exists (
      select 1
      from public.group_members gm
      join public.contacts c on c.id = gm.contact_id
      where gm.group_id = id and c.linked_profile_id = auth.uid()
    )
  );

-- No longer referenced by any policy.
drop function if exists public.can_see_contact(uuid);
