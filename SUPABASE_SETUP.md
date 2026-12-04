# Supabase setup

The frontend clients and Phase 2 email/password authentication use the existing Supabase project. Phase 2 adds only the `profiles` identity table; it does not add business tables or Storage buckets.

## Environment files

- Mobile: `mobile-app/.env` already exists; keep its values. On a new checkout only, copy `mobile-app/.env.example` to `mobile-app/.env`, then set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the project URL and public anon/publishable key.
- Admin website: copy `web-admin/.env.example` to `web-admin/.env.local` on a new checkout. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same project URL and public key used by mobile.
- Both `.gitignore` files ignore real `.env` files while allowing `.env.example` to be committed. Never put a service-role/secret key in either frontend.

The mobile `.env` already existed and was preserved. For this checkout, `web-admin/.env.local` is an ignored local file populated from the same mobile URL and public key. It is not included in Git.

The checked-in `.env.example` files contain placeholders only. Expo exposes variables prefixed with `EXPO_PUBLIC_`; Vite exposes variables prefixed with `VITE_`.

## Install and run

Mobile:

```powershell
cd mobile-app
npm install
npx expo start
```

Admin website:

```powershell
cd web-admin
npm install
npm run dev
```

Restart the relevant dev server after changing an environment file.

## Test the connection

Each app imports its Supabase client at startup and runs `testSupabaseConnection()` in development mode. Check the Expo/Metro terminal for mobile or the browser console for admin. The function is also exported from `src/lib/supabase.js` for other development-only callers. Inspect the returned `connected`, `status`, and `message` fields. The check sends a GET request to the project's Supabase Auth health endpoint; it does not query an application table.

For an additional manual admin check, after starting Vite, call it from the browser developer console:

```js
import('/src/lib/supabase.js').then(({ testSupabaseConnection }) => testSupabaseConnection())
```

The development health check is separate from authentication. It does not query an application table.

A successful health response proves that the URL, public key, network, and Supabase Auth endpoint work. It does not prove that PostgreSQL Data API, tables, RLS, or Storage are configured. A timeout usually means the device cannot reach the network/project; an HTTP 401 usually means the key is wrong or is not a public anon/publishable key. Missing-variable errors point to the relevant app's environment file.

## Phase 2: enable profiles and roles

1. In Supabase Dashboard, open **SQL Editor** and run `supabase/migrations/202612030001_profiles_and_customer_signup.sql`. This repository does not apply migrations remotely. Confirm it finishes successfully before trying signup or login.
2. Public mobile signups create `customer` profiles. The signup code does not send a role.
3. To provision a mechanic or admin, first create the Auth user in **Authentication > Users**. Copy that Auth user's UUID, then run a statement like the appropriate example below in SQL Editor (replace the example UUID and email):

```sql
insert into public.profiles (id, email, role)
values ('00000000-0000-0000-0000-000000000000', 'mechanic@example.com', 'mechanic')
on conflict (id) do update set email = excluded.email, role = excluded.role;
```

Use `'admin'` for an admin account. Run this only as the trusted project owner in SQL Editor, never from either client. Existing Auth users who lack profiles need a profile row provisioned the same way before they can sign in to a role-specific app.

The client can read only the signed-in user's profile. RLS and SQL column grants prevent client roles from inserting/deleting profiles or changing their own role, ID, email, or timestamps. Profile name changes are limited to `full_name`.

Real account flows and role redirection require the migration to be applied and actual customer/mechanic/admin accounts to be provisioned. Those account-dependent checks remain pending until then.
