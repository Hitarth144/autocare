-- Phase 2 only: identity/profile data. This migration creates no business tables.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'customer'
    check (role in ('customer', 'mechanic', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A new signup is always a customer. Client-supplied role metadata is ignored.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    new.email,
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_profile_updated_at();

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own name" on public.profiles;
create policy "Users can update their own name"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Clients can read their own row and update full_name only. Role, id, email,
-- timestamps, inserts, and deletes are unavailable to client roles.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- Needed for the auth.users trigger to invoke this security-definer function.
grant usage on schema public to supabase_auth_admin;

-- Manual provisioning (run as the trusted project owner in Supabase SQL Editor):
-- 1. Create the user in Authentication > Users and copy their Auth user UUID.
-- 2. Run one of these statements, replacing the UUID with that Auth UUID:
--
-- insert into public.profiles (id, email, role)
-- values ('00000000-0000-0000-0000-000000000000', 'mechanic@example.com', 'mechanic')
-- on conflict (id) do update set email = excluded.email, role = excluded.role;
--
-- For an administrator, use role 'admin'. Never grant these roles from a client.
