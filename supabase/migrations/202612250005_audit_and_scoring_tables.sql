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

drop policy if exists "Audit logs: super admins read" on public.audit_logs;
create policy "Audit logs: super admins read"
  on public.audit_logs for select to authenticated
  using (public.current_user_role() = 'super_admin');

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

drop policy if exists "Scoring rules: super admins read" on public.scoring_rules;
create policy "Scoring rules: super admins read"
  on public.scoring_rules for select to authenticated
  using (public.current_user_role() = 'super_admin');

drop policy if exists "Scoring rules: super admins insert" on public.scoring_rules;
create policy "Scoring rules: super admins insert"
  on public.scoring_rules for insert to authenticated
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Scoring rules: super admins update" on public.scoring_rules;
create policy "Scoring rules: super admins update"
  on public.scoring_rules for update to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Scoring rules: super admins delete" on public.scoring_rules;
create policy "Scoring rules: super admins delete"
  on public.scoring_rules for delete to authenticated
  using (public.current_user_role() = 'super_admin');

drop trigger if exists scoring_rules_set_updated_at on public.scoring_rules;
create trigger scoring_rules_set_updated_at
  before update on public.scoring_rules
  for each row execute procedure public.set_profile_updated_at();

insert into public.scoring_rules (rule_key, rule_value, metadata, description)
values
  ('BRAKES_WEIGHT', 0.20, '{"component":"BRAKES"}', 'Brake component weight from healthEngine.js'),
  ('ENGINE_WEIGHT', 0.18, '{"component":"ENGINE"}', 'Engine component weight from healthEngine.js'),
  ('TYRES_WEIGHT', 0.15, '{"component":"TYRES"}', 'Tyre component weight from healthEngine.js'),
  ('BATTERY_WEIGHT', 0.10, '{"component":"BATTERY"}', 'Battery component weight from healthEngine.js'),
  ('SUSPENSION_WEIGHT', 0.10, '{"component":"SUSPENSION"}', 'Suspension component weight from healthEngine.js'),
  ('TRANSMISSION_WEIGHT', 0.10, '{"component":"TRANSMISSION"}', 'Transmission component weight from healthEngine.js'),
  ('COOLING_SYSTEM_WEIGHT', 0.10, '{"component":"COOLING_SYSTEM"}', 'Cooling system component weight from healthEngine.js'),
  ('ELECTRICAL_SYSTEM_WEIGHT', 0.07, '{"component":"ELECTRICAL_SYSTEM"}', 'Electrical system component weight from healthEngine.js'),
  ('BRAKE_PAD_CRITICAL_MM', 2.0, '{"component":"BRAKES"}', 'Brake pad critical threshold from healthEngine.js and safetyEngine.js'),
  ('BRAKE_PAD_WARNING_MM', 3.0, '{"component":"BRAKES"}', 'Brake pad warning threshold from healthEngine.js'),
  ('BRAKE_PAD_MODERATE_MM', 5.0, '{"component":"BRAKES"}', 'Brake pad moderate threshold from healthEngine.js'),
  ('TYRE_TREAD_LEGAL_MINIMUM_MM', 1.6, '{"component":"TYRES"}', 'Tyre tread statutory minimum from healthEngine.js and safetyEngine.js'),
  ('TYRE_TREAD_WARNING_MM', 3.0, '{"component":"TYRES"}', 'Tyre tread warning threshold from healthEngine.js'),
  ('TYRE_TREAD_MODERATE_MM', 4.5, '{"component":"TYRES"}', 'Tyre tread moderate threshold from healthEngine.js'),
  ('BATTERY_CRITICAL_VOLTAGE', 11.8, '{"component":"BATTERY"}', 'Battery critical voltage from healthEngine.js'),
  ('BATTERY_WARNING_VOLTAGE', 12.3, '{"component":"BATTERY"}', 'Battery warning voltage from healthEngine.js')
on conflict (rule_key) do nothing;
