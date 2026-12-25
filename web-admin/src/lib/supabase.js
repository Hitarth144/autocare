
import { createClient } from '@supabase/supabase-js';

// Supabase environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env
  .VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Validate environment configuration
if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in web-admin/.env.local.'
  );
}

// Prevent secret keys from being exposed in frontend
const isLegacyJwt = /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(supabasePublishableKey);
let legacyJwtRole = null;
if (isLegacyJwt) {
  try {
    const payloadSegment = supabasePublishableKey.split('.')[1];
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
    legacyJwtRole = payload.role;
  } catch {
    legacyJwtRole = null;
  }
}

if (supabasePublishableKey.startsWith('sb_secret_') || legacyJwtRole === 'service_role') {
  throw new Error(
    'A Supabase secret/service-role key cannot be used in the admin website. Use a public publishable key.'
  );
}

// Validate Supabase URL
try {
  const parsedUrl = new URL(supabaseUrl);

  if (parsedUrl.protocol !== 'https:') {
    throw new Error();
  }
} catch {
  throw new Error(
    'VITE_SUPABASE_URL must be a valid HTTPS URL.'
  );
}

// Initialize Supabase client
export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Checks Supabase Auth health
 * without requiring an application database table.
 */
export async function testSupabaseConnection() {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 8000);

  try {
    const response = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/auth/v1/health`,
      {
        method: 'GET',
        headers: {
          apikey: supabasePublishableKey,
          Accept: 'application/json',
        },
        signal: controller.signal,
      }
    );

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
      message:
        'Supabase Auth is reachable. This does not verify database tables or Storage.',
    };
  } catch (error) {
    return {
      connected: false,
      message:
        error.name === 'AbortError'
          ? 'Supabase Auth health check timed out.'
          : 'Could not reach Supabase Auth.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
