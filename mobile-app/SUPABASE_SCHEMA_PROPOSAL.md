# Supabase schema proposal (not applied)

The migration `202612070001_business_tables_rls_and_storage.sql` currently limits `inspection_items.component` to `tyre`, `headlight`, `windshield`, `body_panel`, and `battery_terminal`. The mobile inspection workflow requires eight distinct components: engine, battery, brakes, tyres, suspension, transmission, cooling system, and electrical system.

This additive constraint change keeps the existing five values valid and permits the eight workflow values. Review existing policies and database privileges separately before applying it.

```sql
alter table public.inspection_items
  drop constraint if exists inspection_items_component_check;

alter table public.inspection_items
  add constraint inspection_items_component_check
  check (component in (
    'tyre',
    'headlight',
    'windshield',
    'body_panel',
    'battery_terminal',
    'engine',
    'battery',
    'brakes',
    'tyres',
    'suspension',
    'transmission',
    'cooling_system',
    'electrical_system'
  ));
```

The mobile app does not apply this proposal. None of the eight workflow component names match the five current constraint values, so the current schema rejects all eight-component inspection writes. The app reports the mismatch rather than reporting a successful inspection.

The current inspection schema also has no column for the Roboflow damage assessment payload captured by the existing workflow. If that payload must survive app restarts, review this additive field proposal:

```sql
alter table public.inspections
  add column if not exists damage_assessment jsonb not null default '{}'::jsonb;

alter table public.inspection_items
  add column if not exists readings jsonb not null default '{}'::jsonb;
```

This statement is also not applied. Storage of individual vehicle-angle photos needs a separately reviewed relationship because the current schema only has one `inspection_items.image_path` per component and no vehicle-photo collection table.
