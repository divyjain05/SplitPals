-- SplitPals — Row Level Security (flow.md step 5)
--
-- Access model:
--   * A user sees only groups they belong to (as admin, or via a contact whose
--     linked_profile_id is them) and only contacts they own or that appear in
--     such a group.
--   * Membership changes are admin-only.
--   * Expense add/update/delete is allowed for the admin, members flagged
--     can_edit, or any member when the group's members_can_edit is on.
--   * Activity logs are append-only (no update/delete policy).
--
-- Cross-table checks live in SECURITY DEFINER helpers so their internal queries
-- bypass RLS — this is what prevents infinite policy recursion. All policies
-- target the `authenticated` role, so anonymous users are denied everything.

-- ---------------------------------------------------------------------------
-- Helper functions (recursion-safe: security definer + empty search_path)
-- ---------------------------------------------------------------------------
create function public.is_group_admin(gid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = gid and g.admin_id = auth.uid()
  );
$$;

create function public.is_group_member(gid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = gid and g.admin_id = auth.uid()
  ) or exists (
    select 1
    from public.group_members gm
    join public.contacts c on c.id = gm.contact_id
    where gm.group_id = gid and c.linked_profile_id = auth.uid()
  );
$$;

create function public.can_edit_group(gid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = gid and g.admin_id = auth.uid()
  ) or exists (
    select 1
    from public.group_members gm
    join public.contacts c on c.id = gm.contact_id
    join public.groups g on g.id = gm.group_id
    where gm.group_id = gid
      and c.linked_profile_id = auth.uid()
      and (gm.can_edit or g.members_can_edit)
  );
$$;

create function public.can_see_contact(cid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.contacts c
    where c.id = cid and c.owner_id = auth.uid()
  ) or exists (
    select 1 from public.group_members gm
    where gm.contact_id = cid and public.is_group_member(gm.group_id)
  );
$$;

create function public.expense_group(eid uuid)
returns uuid language sql security definer stable set search_path = '' as $$
  select group_id from public.expenses where id = eid;
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table (without this, policies do nothing)
-- ---------------------------------------------------------------------------
alter table profiles        enable row level security;
alter table contacts        enable row level security;
alter table groups          enable row level security;
alter table group_members   enable row level security;
alter table expenses        enable row level security;
alter table expense_splits  enable row level security;
alter table activity_logs   enable row level security;

-- ---------------------------------------------------------------------------
-- profiles — self only (the signup trigger inserts via security definer)
-- ---------------------------------------------------------------------------
create policy profiles_select_self on profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_update_self on profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- contacts — owner writes; owner or group co-members read
-- ---------------------------------------------------------------------------
create policy contacts_select on contacts
  for select to authenticated using (public.can_see_contact(id));
create policy contacts_insert on contacts
  for insert to authenticated with check (owner_id = auth.uid());
create policy contacts_update on contacts
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy contacts_delete on contacts
  for delete to authenticated using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- groups — members read; admin writes
-- ---------------------------------------------------------------------------
create policy groups_select on groups
  for select to authenticated using (public.is_group_member(id));
create policy groups_insert on groups
  for insert to authenticated with check (admin_id = auth.uid());
create policy groups_update on groups
  for update to authenticated using (public.is_group_admin(id)) with check (public.is_group_admin(id));
create policy groups_delete on groups
  for delete to authenticated using (public.is_group_admin(id));

-- ---------------------------------------------------------------------------
-- group_members — members read; admin manages membership
-- ---------------------------------------------------------------------------
create policy group_members_select on group_members
  for select to authenticated using (public.is_group_member(group_id));
create policy group_members_insert on group_members
  for insert to authenticated with check (public.is_group_admin(group_id));
create policy group_members_update on group_members
  for update to authenticated using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));
create policy group_members_delete on group_members
  for delete to authenticated using (public.is_group_admin(group_id));

-- ---------------------------------------------------------------------------
-- expenses — members read; editors write
-- ---------------------------------------------------------------------------
create policy expenses_select on expenses
  for select to authenticated using (public.is_group_member(group_id));
create policy expenses_insert on expenses
  for insert to authenticated with check (public.can_edit_group(group_id));
create policy expenses_update on expenses
  for update to authenticated using (public.can_edit_group(group_id)) with check (public.can_edit_group(group_id));
create policy expenses_delete on expenses
  for delete to authenticated using (public.can_edit_group(group_id));

-- ---------------------------------------------------------------------------
-- expense_splits — scoped to the parent expense's group
-- ---------------------------------------------------------------------------
create policy expense_splits_select on expense_splits
  for select to authenticated using (public.is_group_member(public.expense_group(expense_id)));
create policy expense_splits_insert on expense_splits
  for insert to authenticated with check (public.can_edit_group(public.expense_group(expense_id)));
create policy expense_splits_update on expense_splits
  for update to authenticated using (public.can_edit_group(public.expense_group(expense_id)))
  with check (public.can_edit_group(public.expense_group(expense_id)));
create policy expense_splits_delete on expense_splits
  for delete to authenticated using (public.can_edit_group(public.expense_group(expense_id)));

-- ---------------------------------------------------------------------------
-- activity_logs — members read; editors append. Append-only: no update/delete.
-- ---------------------------------------------------------------------------
create policy activity_logs_select on activity_logs
  for select to authenticated using (public.is_group_member(group_id));
create policy activity_logs_insert on activity_logs
  for insert to authenticated with check (public.can_edit_group(group_id));
