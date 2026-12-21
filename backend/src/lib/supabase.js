import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

if (secretKey && !secretKey.startsWith('sb_secret_')) {
  throw new Error('SUPABASE_SECRET_KEY must be a Supabase secret key.');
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
