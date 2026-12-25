-- Migration: Super Admin role, is_active flag, and admin_exists() RPC
-- Fixes /rest/v1/rpc/admin_exists 401 by granting EXECUTE to anon & authenticated.

alter table public.profiles
  add column if not exists is_active boolean not null default true;

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'mechanic', 'admin', 'super_admin'));

create or replace function public.admin_exists()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.profiles
    where role in ('admin', 'super_admin')
      and is_active = true
  );
$$;

revoke all on function public.admin_exists() from public;
grant execute on function public.admin_exists() to anon, authenticated;

-- Promote your first Super Admin (run in Supabase SQL Editor after creating the user in Auth):
-- update public.profiles
-- set role = 'super_admin', is_active = true
-- where email = 'superadmin@autocare.com';
