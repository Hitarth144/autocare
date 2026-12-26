-- Migration: 202612260004_worker_permissions_and_spend_guard.sql
-- Purpose:
--   1. Allow 'worker' to look up customers by email, list active mechanics,
--      and read/insert/update vehicles for job registration.
--   2. Secure get_customer_total_spend() so a user can only read their own
--      total spend unless they are admin, super_admin, or worker.
-- REVIEW BEFORE RUNNING IN SUPABASE SQL EDITOR.

-- 1. Allow 'worker' in lookup_customer_by_email()
create or replace function public.lookup_customer_by_email(p_email text)
returns table (
  id uuid,
  full_name text,
  email text
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if public.current_user_role() not in ('worker', 'mechanic', 'admin', 'super_admin') then
    raise exception 'Only workers, mechanics, and admins can look up customer accounts.';
  end if;

  return query
  select p.id, p.full_name, p.email
  from public.profiles p
  where lower(btrim(p.email)) = lower(btrim(p_email))
    and p.role = 'customer'
    and p.is_active = true
  limit 1;
end;
$$;

revoke all on function public.lookup_customer_by_email(text) from public;
grant execute on function public.lookup_customer_by_email(text) to authenticated;

-- 2. Safe helper for workers & admins to list active mechanics for job assignment
create or replace function public.list_active_mechanics()
returns table (
  id uuid,
  full_name text,
  email text
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if public.current_user_role() not in ('worker', 'admin', 'super_admin') then
    raise exception 'Only workers and admins can list active mechanics.';
  end if;

  return query
  select p.id, p.full_name, p.email
  from public.profiles p
  where p.role = 'mechanic'
    and p.is_active = true
  order by p.full_name asc nulls last, p.email asc;
end;
$$;

revoke all on function public.list_active_mechanics() from public;
grant execute on function public.list_active_mechanics() to authenticated;

-- 3. Update vehicles RLS policies to include 'worker'
drop policy if exists "Vehicles: mechanics and admins read all" on public.vehicles;
create policy "Vehicles: mechanics and admins read all"
  on public.vehicles for select to authenticated
  using (public.current_user_role() in ('worker', 'mechanic', 'admin', 'super_admin'));

drop policy if exists "Vehicles: mechanics insert" on public.vehicles;
create policy "Vehicles: mechanics insert"
  on public.vehicles for insert to authenticated
  with check (public.current_user_role() in ('worker', 'mechanic', 'admin', 'super_admin'));

drop policy if exists "Vehicles: mechanics update" on public.vehicles;
create policy "Vehicles: mechanics update"
  on public.vehicles for update to authenticated
  using (public.current_user_role() in ('worker', 'mechanic', 'admin', 'super_admin'))
  with check (public.current_user_role() in ('worker', 'mechanic', 'admin', 'super_admin'));

-- 4. Secure get_customer_total_spend(): caller must be that customer OR admin/super_admin/worker
create or replace function public.get_customer_total_spend(p_customer_id uuid)
returns numeric
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if auth.uid() is distinct from p_customer_id
     and public.current_user_role() not in ('admin', 'super_admin', 'worker') then
    raise exception 'Access denied: cannot view another customer''s total spend.';
  end if;

  return (
    select coalesce(sum(sr.total_cost), 0)
    from public.service_records sr
    join public.vehicles v on v.id = sr.vehicle_id
    where v.owner_id = p_customer_id
  );
end;
$$;

revoke all on function public.get_customer_total_spend(uuid) from public;
grant execute on function public.get_customer_total_spend(uuid) to authenticated, service_role;
