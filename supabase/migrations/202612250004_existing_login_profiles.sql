-- Repair existing Supabase Auth accounts that do not yet have a profiles row.
-- Existing profiles are never overwritten; passwords and auth.users are unchanged.

alter table public.profiles
  add column if not exists is_active boolean not null default true;

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

insert into public.profiles (id, full_name, email, role, is_active)
select
  u.id,
  nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
  u.email,
  case
    when u.raw_app_meta_data ->> 'role' in ('customer', 'mechanic', 'admin', 'super_admin')
      then u.raw_app_meta_data ->> 'role'
    else 'customer'
  end,
  true
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.id = u.id
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text := 'customer';
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin'
     and coalesce((new.raw_app_meta_data ->> 'provisioned_by_super_admin')::boolean, false) = true
  then
    assigned_role := 'admin';
  elsif coalesce(new.raw_app_meta_data ->> 'role', '') = 'mechanic' then
    assigned_role := 'mechanic';
  end if;

  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    new.email,
    assigned_role,
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;
