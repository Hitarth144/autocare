-- Migration: 202612260002_worker_role_and_job_lifecycle.sql
-- Worker Role, Car Job Lifecycle, State Machine, Damage JSON & Total Spend
-- Safe, idempotent, RLS-enforced (no USING (true)).
-- REVIEW BEFORE RUNNING IN SUPABASE SQL EDITOR.

-- 1. Add 'worker' to profiles.role
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'worker', 'mechanic', 'admin', 'super_admin'));

-- 2. Job status enum
do $$
begin
  if not exists (select 1 from pg_type where typname = 'job_status') then
    create type public.job_status as enum (
      'registered',
      'assigned',
      'in_progress',
      'ready',
      'delivered'
    );
  end if;
end $$;

-- 3. Jobs table (tracks vehicle lifecycle + stage timestamps)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  worker_id uuid not null references public.profiles(id) on delete restrict,
  mechanic_id uuid references public.profiles(id) on delete restrict,
  status public.job_status not null default 'registered',
  registered_at timestamptz not null default now(),
  assigned_at timestamptz,
  in_progress_at timestamptz,
  ready_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Link inspections & service_records optionally to a job
alter table public.inspections
  add column if not exists job_id uuid references public.jobs(id) on delete set null;

alter table public.service_records
  add column if not exists job_id uuid references public.jobs(id) on delete set null;

-- 4. Confirmed damage detections JSONB shape:
--    [{ "class": "dent", "confidence": 0.91, "bbox": { "x": 120, "y": 80, "width": 64, "height": 48 } }]
alter table public.inspections
  add column if not exists confirmed_damage jsonb not null default '[]'::jsonb;

alter table public.inspection_items
  add column if not exists confirmed_damage jsonb not null default '[]'::jsonb;

-- 5. Fix 8-component check constraint (matches InspectionWizardScreen.js + preserves legacy 5)
alter table public.inspection_items
  drop constraint if exists inspection_items_component_check;

alter table public.inspection_items
  add constraint inspection_items_component_check
  check (component in (
    'engine', 'battery', 'brakes', 'tyres',
    'suspension', 'transmission', 'cooling_system', 'electrical_system',
    'tyre', 'headlight', 'windshield', 'body_panel', 'battery_terminal'
  ));

-- 6. Database-enforced job status transitions + role authorization + stage timestamps
create or replace function public.enforce_job_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'registered' then
      raise exception 'New jobs must start in registered status.';
    end if;
    new.registered_at := coalesce(new.registered_at, now());
    return new;
  end if;

  if new.status is distinct from old.status then
    select p.role into v_role
    from public.profiles p
    where p.id = auth.uid() and p.is_active = true;

    -- Allowed transitions:
    -- registered  -> assigned     (worker, admin) [requires mechanic_id]
    -- assigned    -> in_progress  (assigned mechanic, admin)
    -- in_progress -> ready        (assigned mechanic, admin)
    -- ready       -> delivered    (worker, admin)
    if old.status = 'registered' and new.status = 'assigned' then
      if v_role not in ('worker', 'admin') then
        raise exception 'Only workers or admins can assign a mechanic.';
      end if;
      if new.mechanic_id is null then
        raise exception 'mechanic_id is required to move job to assigned.';
      end if;
      new.assigned_at := now();

    elsif old.status = 'assigned' and new.status = 'in_progress' then
      if not ((v_role = 'mechanic' and old.mechanic_id = auth.uid()) or v_role = 'admin') then
        raise exception 'Only the assigned mechanic or admin can start this job.';
      end if;
      new.in_progress_at := now();

    elsif old.status = 'in_progress' and new.status = 'ready' then
      if not ((v_role = 'mechanic' and old.mechanic_id = auth.uid()) or v_role = 'admin') then
        raise exception 'Only the assigned mechanic or admin can mark this job ready.';
      end if;
      new.ready_at := now();

    elsif old.status = 'ready' and new.status = 'delivered' then
      if v_role not in ('worker', 'admin') then
        raise exception 'Only workers or admins can mark a job delivered.';
      end if;
      new.delivered_at := now();

    else
      raise exception 'Invalid job status transition: % -> %', old.status, new.status;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_job_transition on public.jobs;
create trigger trg_enforce_job_transition
  before insert or update on public.jobs
  for each row execute procedure public.enforce_job_transition();

-- 7. Total spend helper: SUM(service_records.total_cost) per customer
create or replace function public.get_customer_total_spend(p_customer_id uuid)
returns numeric
language sql
security definer
set search_path = ''
stable
as $$
  select coalesce(sum(sr.total_cost), 0)
  from public.service_records sr
  join public.vehicles v on v.id = sr.vehicle_id
  where v.owner_id = p_customer_id;
$$;

revoke all on function public.get_customer_total_spend(uuid) from public;
grant execute on function public.get_customer_total_spend(uuid) to authenticated, service_role;

-- 8. RLS on public.jobs (No USING (true))
alter table public.jobs enable row level security;
revoke all on table public.jobs from anon, authenticated;
grant select, insert, update on table public.jobs to authenticated;
grant select, insert, update, delete on table public.jobs to service_role;

drop policy if exists "Jobs: admin read all" on public.jobs;
create policy "Jobs: admin read all"
  on public.jobs for select to authenticated
  using (public.current_user_role() in ('admin', 'super_admin'));

drop policy if exists "Jobs: worker read all" on public.jobs;
create policy "Jobs: worker read all"
  on public.jobs for select to authenticated
  using (public.current_user_role() = 'worker');

drop policy if exists "Jobs: mechanic read assigned" on public.jobs;
create policy "Jobs: mechanic read assigned"
  on public.jobs for select to authenticated
  using (public.current_user_role() = 'mechanic' and mechanic_id = auth.uid());

drop policy if exists "Jobs: customer read own" on public.jobs;
create policy "Jobs: customer read own"
  on public.jobs for select to authenticated
  using (public.current_user_role() = 'customer' and customer_id = auth.uid());

drop policy if exists "Jobs: worker and admin insert" on public.jobs;
create policy "Jobs: worker and admin insert"
  on public.jobs for insert to authenticated
  with check (public.current_user_role() in ('worker', 'admin'));

drop policy if exists "Jobs: worker, assigned mechanic, and admin update" on public.jobs;
create policy "Jobs: worker, assigned mechanic, and admin update"
  on public.jobs for update to authenticated
  using (
    public.current_user_role() in ('worker', 'admin')
    or (public.current_user_role() = 'mechanic' and mechanic_id = auth.uid())
  )
  with check (
    public.current_user_role() in ('worker', 'admin')
    or (public.current_user_role() = 'mechanic' and mechanic_id = auth.uid())
  );
