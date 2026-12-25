-- Trusted role assignment for backend-provisioned Admin accounts.
-- Customer and direct client signups always remain customers.

alter table public.profiles
  add column if not exists is_active boolean not null default true;

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text := 'customer';
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin'
     and coalesce((new.raw_app_meta_data ->> 'provisioned_by_super_admin')::boolean, false) = true
  then
    assigned_role := 'admin';
  end;

  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    new.email,
    assigned_role,
    true
  )
  on conflict (id) do update
    set
      full_name = excluded.full_name,
      email = excluded.email,
      role = excluded.role,
      is_active = true;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Secure the existing first-Super-Admin setup RPC.
create or replace function public.claim_first_admin()
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  calling_user_id uuid := auth.uid();
  claimed_profile public.profiles;
begin
  if calling_user_id is null then
    raise exception 'Authentication is required';
  end if;

  if exists (
    select 1
    from public.profiles
    where role in ('admin', 'super_admin')
      and is_active = true
  ) then
    raise exception 'An active administrator already exists';
  end if;

  update public.profiles
  set role = 'super_admin',
      is_active = true
  where id = calling_user_id
    and role = 'customer'
  returning * into claimed_profile;

  if claimed_profile.id is null then
    raise exception 'Only the authenticated customer account may claim first admin';
  end if;

  return claimed_profile;
end;
$$;

revoke all on function public.claim_first_admin() from public;
grant execute on function public.claim_first_admin() to authenticated;
