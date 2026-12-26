import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { invalidateBackendConnection, resolveApiBaseUrl } from './backendConnection';
import { supabase } from '../lib/supabase';

function errorResult(message) {
  return { status: 'error', label: null, confidence: null, error: message };
}

export async function classifyDamagePhoto(photoUri) {
  const baseUrl = await resolveApiBaseUrl();
  if (!baseUrl) return errorResult('Backend unreachable.');

  const formData = new FormData();
  try {
    if (Platform.OS === 'web') {
      const localResponse = await fetch(photoUri);
      if (!localResponse.ok) return errorResult('Photo could not be read.');
      formData.append('photo', await localResponse.blob(), 'photo.jpg');
    } else {
      const file = new File(photoUri);
      if (!file.exists || file.size === 0) return errorResult('Photo could not be read.');
      formData.append('photo', file);
    }
  } catch (error) {
    return errorResult(error.message || 'Photo could not be read.');
  }

  let response;
  try {
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError || !authData.session?.access_token) {
      return errorResult('Sign in as a mechanic or admin to classify damage.');
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    const upload = Platform.OS === 'web' ? fetch : expoFetch;
    try {
      response = await upload(`${baseUrl}/predict/damage`, {
        method: 'POST',
        body: formData,
        headers: { Authorization: `Bearer ${authData.session.access_token}` },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (error) {
    invalidateBackendConnection(baseUrl);
    if (error.name === 'AbortError') return errorResult('Damage analysis timed out. Retry.');
    return errorResult('Could not reach the backend. Check your network and retry.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.label !== 'string') {
    return errorResult(data?.error || data?.message || `Server returned ${response.status}.`);
  }
  return { status: 'done', label: data.label, confidence: data.confidence };
}
