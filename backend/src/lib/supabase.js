import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const secretKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();

const missing = [];
if (!supabaseUrl) missing.push('SUPABASE_URL');
if (!secretKey) missing.push('SUPABASE_SECRET_KEY');

if (missing.length > 0) {
  console.error(`[Backend Supabase] Missing required environment variable(s) in backend/src/.env: ${missing.join(', ')}`);
}

if (secretKey && !secretKey.startsWith('sb_secret_') && !secretKey.startsWith('eyJ')) {
  throw new Error('SUPABASE_SECRET_KEY must be a Supabase secret or service_role key.');
}

export const supabase =
  supabaseUrl && secretKey
    ? createClient(supabaseUrl, secretKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;
