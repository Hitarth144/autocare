-- Safe, idempotent migration for AutoCare Intelligence business tables,
-- customer email lookup function, RLS policies, and private storage bucket.
-- Keeps all existing auth.users and public.profiles intact.

-- 1. Helper function to read current user's role without RLS recursion
create or replace function public.current_user_role()
returns text
language sql
security definer
set search_path = ''
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

-- 2. Safe customer lookup by email (for mechanics/admins linking a vehicle)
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
  if public.current_user_role() not in ('mechanic', 'admin') then
    raise exception 'Only mechanics and admins can look up customer accounts.';
  end if;

  return query
  select p.id, p.full_name, p.email
  from public.profiles p
  where lower(btrim(p.email)) = lower(btrim(p_email))
    and p.role = 'customer'
  limit 1;
end;
$$;

revoke all on function public.lookup_customer_by_email(text) from public;
grant execute on function public.lookup_customer_by_email(text) to authenticated;

-- 3. Business tables
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  registration_number text not null unique,
  make text,
  model text,
  year integer,
  odometer_km integer not null default 0,
  health_score integer,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  mechanic_id uuid not null references public.profiles (id),
  status text not null default 'draft' check (status in ('draft', 'approved')),
  odometer_km integer,
  health_score integer,
  summary text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_items (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.inspections (id) on delete cascade,
  component text not null check (component in ('tyre', 'headlight', 'windshield', 'body_panel', 'battery_terminal')),
  condition text not null default 'unclear' check (condition in ('good', 'warning', 'critical', 'unclear')),
  confidence text not null default 'low' check (confidence in ('low', 'medium', 'high')),
  issues jsonb not null default '[]'::jsonb,
  recommendation text,
  image_path text,
  created_at timestamptz not null default now(),
  unique (inspection_id, component)
);

create table if not exists public.service_records (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  mechanic_id uuid not null references public.profiles (id),
  service_date date not null default current_date,
  items jsonb not null default '[]'::jsonb,
  total_cost numeric(12, 2) not null default 0,
  bill_image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  vehicle_id uuid references public.vehicles (id) on delete cascade,
  inspection_id uuid references public.inspections (id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Enable RLS on all business tables
alter table public.vehicles enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_items enable row level security;
alter table public.service_records enable row level security;
alter table public.notifications enable row level security;

-- 5. RLS Policies: vehicles
drop policy if exists "Vehicles: mechanics and admins read all" on public.vehicles;
create policy "Vehicles: mechanics and admins read all"
  on public.vehicles for select to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Vehicles: customers read own" on public.vehicles;
create policy "Vehicles: customers read own"
  on public.vehicles for select to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Vehicles: mechanics insert" on public.vehicles;
create policy "Vehicles: mechanics insert"
  on public.vehicles for insert to authenticated
  with check (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Vehicles: mechanics update" on public.vehicles;
create policy "Vehicles: mechanics update"
  on public.vehicles for update to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'))
  with check (public.current_user_role() in ('mechanic', 'admin'));

-- 6. RLS Policies: inspections
drop policy if exists "Inspections: mechanics and admins read all" on public.inspections;
create policy "Inspections: mechanics and admins read all"
  on public.inspections for select to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Inspections: customers read own approved" on public.inspections;
create policy "Inspections: customers read own approved"
  on public.inspections for select to authenticated
  using (
    status = 'approved'
    and exists (
      select 1 from public.vehicles v
      where v.id = inspections.vehicle_id and v.owner_id = auth.uid()
    )
  );

drop policy if exists "Inspections: mechanics insert" on public.inspections;
create policy "Inspections: mechanics insert"
  on public.inspections for insert to authenticated
  with check (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Inspections: mechanics update" on public.inspections;
create policy "Inspections: mechanics update"
  on public.inspections for update to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'))
  with check (public.current_user_role() in ('mechanic', 'admin'));

-- 7. RLS Policies: inspection_items
drop policy if exists "Inspection items: mechanics and admins read all" on public.inspection_items;
create policy "Inspection items: mechanics and admins read all"
  on public.inspection_items for select to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Inspection items: customers read own approved" on public.inspection_items;
create policy "Inspection items: customers read own approved"
  on public.inspection_items for select to authenticated
  using (
    exists (
      select 1 from public.inspections i
      join public.vehicles v on v.id = i.vehicle_id
      where i.id = inspection_items.inspection_id
        and i.status = 'approved'
        and v.owner_id = auth.uid()
    )
  );

drop policy if exists "Inspection items: mechanics insert" on public.inspection_items;
create policy "Inspection items: mechanics insert"
  on public.inspection_items for insert to authenticated
  with check (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Inspection items: mechanics update" on public.inspection_items;
create policy "Inspection items: mechanics update"
  on public.inspection_items for update to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'))
  with check (public.current_user_role() in ('mechanic', 'admin'));

-- 8. RLS Policies: service_records
drop policy if exists "Service records: mechanics and admins read all" on public.service_records;
create policy "Service records: mechanics and admins read all"
  on public.service_records for select to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Service records: customers read own" on public.service_records;
create policy "Service records: customers read own"
  on public.service_records for select to authenticated
  using (
    exists (
      select 1 from public.vehicles v
      where v.id = service_records.vehicle_id and v.owner_id = auth.uid()
    )
  );

drop policy if exists "Service records: mechanics insert" on public.service_records;
create policy "Service records: mechanics insert"
  on public.service_records for insert to authenticated
  with check (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Service records: mechanics update" on public.service_records;
create policy "Service records: mechanics update"
  on public.service_records for update to authenticated
  using (public.current_user_role() in ('mechanic', 'admin'))
  with check (public.current_user_role() in ('mechanic', 'admin'));

-- 9. RLS Policies: notifications
drop policy if exists "Notifications: users read own" on public.notifications;
create policy "Notifications: users read own"
  on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Notifications: mechanics insert on approval" on public.notifications;
create policy "Notifications: mechanics insert on approval"
  on public.notifications for insert to authenticated
  with check (public.current_user_role() in ('mechanic', 'admin'));

drop policy if exists "Notifications: users mark own read" on public.notifications;
create policy "Notifications: users mark own read"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 10. Private Storage Bucket: inspection-photos
insert into storage.buckets (id, name, public)
values ('inspection-photos', 'inspection-photos', false)
on conflict (id) do nothing;

drop policy if exists "Inspection photos: mechanics and admins full access" on storage.objects;
create policy "Inspection photos: mechanics and admins full access"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'inspection-photos'
    and public.current_user_role() in ('mechanic', 'admin')
  )
  with check (
    bucket_id = 'inspection-photos'
    and public.current_user_role() in ('mechanic', 'admin')
  );

drop policy if exists "Inspection photos: customers read own vehicle photos" on storage.objects;
create policy "Inspection photos: customers read own vehicle photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'inspection-photos'
    and exists (
      select 1 from public.vehicles v
      where v.id::text = (storage.foldername(name))[1]
        and v.owner_id = auth.uid()
    )
  );
