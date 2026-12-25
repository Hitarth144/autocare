import 'react-native-url-polyfill/auto';

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and a public anon or publishable key in mobile-app/.env.',
  );
}

const isLegacyJwt = /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(supabaseAnonKey);
let legacyJwtRole = null;
if (isLegacyJwt) {
  try {
    const payloadSegment = supabaseAnonKey.split('.')[1];
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    legacyJwtRole = payload.role;
  } catch {
    legacyJwtRole = null;
  }
}

if (supabaseAnonKey.startsWith('sb_secret_') || legacyJwtRole === 'service_role') {
  throw new Error('A Supabase secret/service-role key cannot be used in the mobile app. Use a public anon/publishable key.');
}

try {
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== 'https:') throw new Error();
} catch {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL must be a valid HTTPS URL.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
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
