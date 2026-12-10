import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { invalidateBackendConnection, resolveApiBaseUrl } from './backendConnection';

function pending(message) {
  console.warn('[Damage prediction]', message);
  return { status: 'pending', label: null, confidence: null };
}

export async function classifyDamagePhoto(photoUri) {
  const baseUrl = await resolveApiBaseUrl();
  if (!baseUrl) return pending('Backend unreachable.');

  const formData = new FormData();
  try {
    if (Platform.OS === 'web') {
      const localResponse = await fetch(photoUri);
      if (!localResponse.ok) return pending('Photo could not be read.');
      formData.append('photo', await localResponse.blob(), 'photo.jpg');
    } else {
      const file = new File(photoUri);
      if (!file.exists || file.size === 0) return pending('Photo could not be read.');
      formData.append('photo', file);
    }
  } catch (error) {
    return pending(error.message || 'Photo could not be read.');
  }

  let response;
  try {
    const upload = Platform.OS === 'web' ? fetch : expoFetch;
    response = await upload(`${baseUrl}/predict/damage`, { method: 'POST', body: formData });
  } catch (error) {
    invalidateBackendConnection(baseUrl);
    return pending(error.message || 'Photo upload could not reach the backend.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.label !== 'string') {
    return pending(data?.error || data?.message || `Server returned ${response.status}.`);
  }
  return { status: 'done', label: data.label, confidence: data.confidence };
}
