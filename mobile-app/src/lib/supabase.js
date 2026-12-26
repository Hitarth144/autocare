import 'react-native-url-polyfill/auto';

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)?.trim();

const placeholderPattern = /^(undefined|null|your[_-]?supabase|https?:\/\/(?:example|placeholder)\b|<.*>)$/i;
let configError = '';
let validUrl = null;

if (!supabaseUrl || placeholderPattern.test(supabaseUrl)) {
  configError = 'Supabase URL not configured';
} else {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== 'https:' || placeholderPattern.test(parsedUrl.hostname)) {
      throw new Error();
    }
    validUrl = parsedUrl;
  } catch {
    configError = 'Supabase URL not configured';
  }
}

if (!configError && (!supabaseAnonKey || placeholderPattern.test(supabaseAnonKey))) {
  configError = 'Supabase publishable key not configured';
}

if (!configError && supabaseAnonKey.startsWith('sb_secret_')) {
  configError = 'A Supabase secret/service-role key cannot be used in the mobile app.';
}

export const supabaseConfigError = configError;
export const supabaseHost = validUrl?.host || null;
export const supabase = configError
  ? null
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });

/** Checks Supabase Auth health without requiring an application table. */
export async function testSupabaseConnection() {
  if (!supabase || supabaseConfigError) {
    return {
      connected: false,
      status: null,
      message: supabaseConfigError || 'Supabase URL not configured',
    };
  }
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
