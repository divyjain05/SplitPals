-- flow.md settings: store locale preferences on the profile. currency already
-- exists (0001). Nullable — existing rows keep working; RLS (profiles_update_self)
-- already guards writes.
alter table public.profiles
  add column if not exists country text,
  add column if not exists timezone text;
