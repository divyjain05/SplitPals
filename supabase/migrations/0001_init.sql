-- SplitPals — initial schema (flow.md step 3)
-- Tables + constraints only. The signup trigger is step 4 (0002),
-- Row Level Security is step 5 (0003).
--
-- Design notes:
--   * Money is numeric(12,2), never float.
--   * A member's status (active/invited/ghost) is DERIVED, not stored:
--       linked_profile_id set            -> active
--       email set, no linked_profile_id  -> invited
--       no email                         -> ghost
--   * Single currency per group is assumed (per-user `currency` preference).
--     ponytail: multi-currency is YAGNI until someone actually needs it.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type member_role as enum ('admin', 'member');

-- ---------------------------------------------------------------------------
-- profiles — one row per real logged-in account (mirrors auth.users)
-- ---------------------------------------------------------------------------
create table profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null,
  email      text not null unique,
  currency   text not null default 'INR',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- contacts — the permanent "All Members" directory. One row per person you
-- have ever added. Reused across every group you create.
-- ---------------------------------------------------------------------------
create table contacts (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references profiles (id) on delete cascade,
  name              text not null,
  email             text,
  linked_profile_id uuid references profiles (id) on delete set null,
  signup_token      uuid not null default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  -- same email is never stored twice for one owner. NULLs are distinct,
  -- so multiple name-only (ghost) contacts are allowed.
  unique (owner_id, email)
);

create index contacts_owner_idx on contacts (owner_id);
create index contacts_linked_profile_idx on contacts (linked_profile_id);

-- ---------------------------------------------------------------------------
-- groups — one admin each
-- ---------------------------------------------------------------------------
create table groups (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  admin_id         uuid not null references profiles (id) on delete cascade,
  members_can_edit boolean not null default false,
  created_at       timestamptz not null default now()
);

create index groups_admin_idx on groups (admin_id);

-- ---------------------------------------------------------------------------
-- group_members — a group's current members, each pointing at a contact
-- ---------------------------------------------------------------------------
create table group_members (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references groups (id) on delete cascade,
  contact_id uuid not null references contacts (id) on delete cascade,
  role       member_role not null default 'member',
  can_edit   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (group_id, contact_id)
);

create index group_members_group_idx on group_members (group_id);
create index group_members_contact_idx on group_members (contact_id);

-- ---------------------------------------------------------------------------
-- expenses
-- ---------------------------------------------------------------------------
create table expenses (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references groups (id) on delete cascade,
  description       text not null,
  amount            numeric(12, 2) not null check (amount > 0),
  category          text not null default 'Misc',
  paid_by_member_id uuid not null references group_members (id) on delete restrict,
  created_by        uuid references profiles (id) on delete set null,
  -- idempotency: a double-clicked submit reuses the same token, so the
  -- second insert is rejected instead of creating a duplicate expense.
  client_token      uuid not null,
  created_at        timestamptz not null default now(),
  unique (group_id, client_token)
);

create index expenses_group_idx on expenses (group_id);

-- ---------------------------------------------------------------------------
-- expense_splits — how one expense is shared across members
-- (sum(share_amount) == expenses.amount is enforced in the server action,
--  not the DB — a cross-row CHECK needs a trigger. ponytail: verified in the
--  step-21 end-to-end test, not worth a trigger yet.)
-- ---------------------------------------------------------------------------
create table expense_splits (
  id           uuid primary key default gen_random_uuid(),
  expense_id   uuid not null references expenses (id) on delete cascade,
  member_id    uuid not null references group_members (id) on delete restrict,
  share_amount numeric(12, 2) not null check (share_amount >= 0),
  unique (expense_id, member_id)
);

create index expense_splits_expense_idx on expense_splits (expense_id);

-- ---------------------------------------------------------------------------
-- activity_logs — every add/update/delete writes one row; shown at the
-- bottom of the group page
-- ---------------------------------------------------------------------------
create table activity_logs (
  id               uuid primary key default gen_random_uuid(),
  group_id         uuid not null references groups (id) on delete cascade,
  actor_profile_id uuid references profiles (id) on delete set null,
  action           text not null,
  entity_type      text not null,
  entity_id        uuid,
  summary          text not null,
  created_at       timestamptz not null default now()
);

create index activity_logs_group_idx on activity_logs (group_id, created_at desc);
