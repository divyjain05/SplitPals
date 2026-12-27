-- SplitPals — signup trigger (flow.md step 4)
-- When a new auth user is created, mirror them into public.profiles.
-- Linking pending invite contacts to the new account happens in step 11.
--
-- security definer + empty search_path is the Supabase-recommended secure
-- pattern: it stops search_path hijacking, so every object is fully qualified.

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
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
