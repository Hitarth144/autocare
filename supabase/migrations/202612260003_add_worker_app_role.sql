-- Migration: 202612260003_add_worker_app_role.sql
-- Purpose: Safely add 'worker' to public.app_role enum in its own migration file
--          so fresh databases and existing databases both work cleanly.
-- REVIEW BEFORE RUNNING IN SUPABASE SQL EDITOR.

do $$
begin
  if exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'app_role'
  ) then
    alter type public.app_role add value if not exists 'worker';
  end if;
end $$;
