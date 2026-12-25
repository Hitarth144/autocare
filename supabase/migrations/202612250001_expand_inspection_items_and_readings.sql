-- Idempotent, non-destructive migration to expand inspection_items.component
-- and add missing inspection readings & damage assessment columns.
-- Does not drop any tables or modify existing RLS policies.

alter table public.inspection_items
  drop constraint if exists inspection_items_component_check;

alter table public.inspection_items
  add constraint inspection_items_component_check
  check (component in (
    -- Existing 5 values (preserved)
    'tyre',
    'headlight',
    'windshield',
    'body_panel',
    'battery_terminal',
    -- 8 mobile inspection wizard values
    'engine',
    'battery',
    'brakes',
    'tyres',
    'suspension',
    'transmission',
    'cooling_system',
    'electrical_system'
  ));

alter table public.inspections
  add column if not exists damage_assessment jsonb not null default '{}'::jsonb;

alter table public.inspection_items
  add column if not exists readings jsonb not null default '{}'::jsonb,
  add column if not exists predicted_class text,
  add column if not exists damage_confidence numeric,
  add column if not exists mechanic_confirmed boolean not null default false,
  add column if not exists final_class text;
