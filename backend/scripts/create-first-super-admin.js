import 'dotenv/config';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabase } from '../src/lib/supabase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../src/.env') });

const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD;
const fullName = process.env.SUPER_ADMIN_NAME?.trim() || 'Super Admin';

if (!email || !password) {
  console.error('Error: Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD environment variables.');
  process.exit(1);
}

if (!supabase) {
  console.error('Error: Backend Supabase client is not configured (check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).');
  process.exit(1);
}

const { data: existingProfile, error: lookupErr } = await supabase
  .from('profiles')
  .select('id, email, role, is_active')
  .eq('email', email)
  .maybeSingle();

if (lookupErr) {
  console.error('Database lookup error:', lookupErr.message);
  process.exit(1);
}

if (existingProfile) {
  console.log(`Account "${email}" already exists (role: ${existingProfile.role}, is_active: ${existingProfile.is_active}). No changes were made.`);
  process.exit(0);
}

const { data: created, error: createErr } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
});

if (createErr || !created?.user) {
  console.error('Failed to create Super Admin in Supabase Auth:', createErr?.message || 'Unknown error');
  process.exit(1);
}

const { error: upsertErr } = await supabase
  .from('profiles')
  .upsert({
    id: created.user.id,
    email: created.user.email,
    full_name: fullName,
    role: 'super_admin',
    is_active: true,
  });

if (upsertErr) {
  console.error('Created Auth user, but failed to set super_admin profile:', upsertErr.message);
  process.exit(1);
}

console.log(`First Super Admin created successfully: ${created.user.email} (id: ${created.user.id})`);
