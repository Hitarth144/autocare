-- Safe, idempotent migration to fix:
--   ERROR: 42703: record "new" has no field "updated_at"
-- when updating public.profiles (e.g. promoting a user to 'admin').

-- 1. Add missing columns if public.profiles already existed before 202612030001
alter table public.profiles
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists role text not null default 'customer',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- 2. Safely recreate the updated_at trigger function and trigger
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

-- 3. Ensure RLS remains enabled and authenticated users can read their own profile
alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

-- 4. Provision/Promote an existing user to admin (run in Supabase SQL Editor):
-- Replace with your actual email or Auth UUID:
--
-- update public.profiles
-- set role = 'admin'
-- where email = 'your-admin-email@example.com';
