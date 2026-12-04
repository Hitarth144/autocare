import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in web-admin/.env.local.',
  );
}

if (supabaseAnonKey.startsWith('sb_secret_')) {
  throw new Error('A Supabase secret/service-role key cannot be used in the admin website. Use a public anon/publishable key.');
}

try {
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== 'https:') throw new Error();
} catch {
  throw new Error('VITE_SUPABASE_URL must be a valid HTTPS URL.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

/** Checks Supabase Auth health without requiring an application table. */
export async function testSupabaseConnection() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: supabaseAnonKey, Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        connected: false,
        status: response.status,
        message: `Supabase Auth health check returned HTTP ${response.status}.`,
      };
    }

    const health = await response.json().catch(() => ({}));
    return {
      connected: true,
      status: response.status,
      service: health.name || 'Supabase Auth',
      version: health.version || null,
      message: 'Supabase Auth is reachable. This does not verify database tables or Storage.',
    };
  } catch (error) {
    return {
      connected: false,
      message: error.name === 'AbortError' ? 'Supabase Auth health check timed out.' : 'Could not reach Supabase Auth.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
