-- Migration: 202612260001_fix_profiles_grants_audit_and_scoring.sql
-- Purpose:
--   (a) Add minimum required GRANTs on public.profiles and fix the recursive
--       super_admin SELECT policy (use SECURITY DEFINER current_user_role()).
--   (b) Ensure public.audit_logs and public.scoring_rules exist with RLS enabled,
--       admin / super_admin-only policies, and minimum GRANTs for service_role
--       and authenticated.
--   (c) Never uses USING (true). Never disables RLS. Does not delete users.
--
-- REVIEW THIS FILE BEFORE RUNNING IN SUPABASE SQL EDITOR.

-- 1. public.profiles: ensure is_active & role constraint + minimum GRANTs
alter table public.profiles
  add column if not exists is_active boolean not null default true;

alter table public.profiles enable row level security;

-- Helper function (SECURITY DEFINER avoids RLS recursion)
create or replace function public.current_user_role()
returns text
language sql
security definer
set search_path = ''
stable
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and is_active = true;
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated, service_role;

-- Minimum GRANTs on public.profiles
grant usage on schema public to authenticated, service_role;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;
grant select, insert, update on table public.profiles to service_role;

-- Non-recursive RLS policies on public.profiles
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Super admins can read all profiles" on public.profiles;
create policy "Super admins can read all profiles"
  on public.profiles for select to authenticated
  using (public.current_user_role() in ('super_admin', 'admin'));

drop policy if exists "Users can update their own name" on public.profiles;
create policy "Users can update their own name"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. public.audit_logs: ensure table, RLS, admin-only policies & minimum GRANTs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_name text,
  actor_role text,
  action text not null,
  entity_type text,
  entity_id text,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

revoke all on table public.audit_logs from anon, authenticated;
grant select on table public.audit_logs to authenticated;
grant select, insert on table public.audit_logs to service_role;

drop policy if exists "Audit logs: super admins read" on public.audit_logs;
drop policy if exists "Audit logs: admins read" on public.audit_logs;
create policy "Audit logs: admins read"
  on public.audit_logs for select to authenticated
  using (public.current_user_role() in ('admin', 'super_admin'));

-- 3. public.scoring_rules: ensure table, RLS, admin-only policies & minimum GRANTs
create table if not exists public.scoring_rules (
  id uuid primary key default gen_random_uuid(),
  rule_key text not null unique,
  rule_value numeric not null,
  metadata jsonb not null default '{}'::jsonb,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.scoring_rules enable row level security;

revoke all on table public.scoring_rules from anon, authenticated;
grant select, insert, update, delete on table public.scoring_rules to authenticated;
grant select, insert, update, delete on table public.scoring_rules to service_role;

drop policy if exists "Scoring rules: super admins read" on public.scoring_rules;
drop policy if exists "Scoring rules: admins read" on public.scoring_rules;
create policy "Scoring rules: admins read"
  on public.scoring_rules for select to authenticated
  using (public.current_user_role() in ('admin', 'super_admin'));

drop policy if exists "Scoring rules: super admins insert" on public.scoring_rules;
drop policy if exists "Scoring rules: admins insert" on public.scoring_rules;
create policy "Scoring rules: admins insert"
  on public.scoring_rules for insert to authenticated
  with check (public.current_user_role() in ('admin', 'super_admin'));

drop policy if exists "Scoring rules: super admins update" on public.scoring_rules;
drop policy if exists "Scoring rules: admins update" on public.scoring_rules;
create policy "Scoring rules: admins update"
  on public.scoring_rules for update to authenticated
  using (public.current_user_role() in ('admin', 'super_admin'))
  with check (public.current_user_role() in ('admin', 'super_admin'));

drop policy if exists "Scoring rules: super admins delete" on public.scoring_rules;
drop policy if exists "Scoring rules: admins delete" on public.scoring_rules;
create policy "Scoring rules: admins delete"
  on public.scoring_rules for delete to authenticated
  using (public.current_user_role() in ('admin', 'super_admin'));
