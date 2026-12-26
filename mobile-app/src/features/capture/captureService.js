import { supabase } from '../../lib/supabase';

/**
 * Uploads a compressed JPEG photo to the private `inspection-photos` bucket.
 * Path format: {vehicle_id}/{inspection_id}/{file}.jpg
 */
export async function uploadInspectionPhoto({ uri, vehicleId, inspectionId, fileName }) {
  const safeVehicleId = vehicleId || 'unassigned-vehicle';
  const safeInspectionId = inspectionId || 'draft-inspection';
  const safeFile = fileName || `photo-${Date.now()}`;
  const imagePath = `${safeVehicleId}/${safeInspectionId}/${safeFile}.jpg`;

  const response = await fetch(uri);
  const blob = await response.blob();

  const { error } = await supabase.storage
    .from('inspection-photos')
    .upload(imagePath, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  return imagePath;
}

/**
 * Sends a photo to the Express backend `POST /api/predict/damage` (local ONNX model)
 * using the authenticated user's Supabase access token and EXPO_PUBLIC_BACKEND_URL.
 */
export async function predictDamageWithToken({ uri }) {
  const apiUrl = process.env.EXPO_PUBLIC_BACKEND_URL?.trim()?.replace(/\/$/, '');
  if (!apiUrl) {
    throw new Error('EXPO_PUBLIC_BACKEND_URL is not configured in mobile-app/.env.');
  }

  const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !session?.access_token) {
    throw new Error('You must be signed in as a mechanic or admin to run damage prediction.');
  }

  const formData = new FormData();
  formData.append('photo', {
    uri,
    name: `damage-${Date.now()}.jpg`,
    type: 'image/jpeg',
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetch(`${apiUrl}/api/predict/damage`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Damage analysis timed out. Check the backend connection and retry.');
    }
    throw new Error('Could not reach the damage-analysis backend. Check your network and retry.');
  } finally {
    clearTimeout(timeoutId);
  }

  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.success === false) {
    throw new Error(json.message || `Damage prediction failed (HTTP ${response.status}).`);
  }

  const predictedClass = json.label || json.predicted_class || json.class || json.prediction;
  const damageConfidence = Number(json.confidence ?? json.damage_confidence);
  if (!predictedClass || !Number.isFinite(damageConfidence)) {
    throw new Error(json.message || 'Damage prediction response did not include a class and confidence.');
  }

  return {
    ok: true,
    task: 'damage',
    data: {
      predicted_class: predictedClass,
      damage_confidence: damageConfidence,
      final_class: predictedClass,
      mechanic_confirmed: false,
    },
    confidence: damageConfidence >= 0.75 ? 'high' : damageConfidence >= 0.45 ? 'medium' : 'low',
    error: null,
  };
}

/**
 * Calls the `ai-agents` Supabase Edge Function, or returns clearly labelled
 * mock data when `mockMode` is explicitly enabled (off by default).
 */
export async function invokeAiAgent({ task, imagePath, component, items = [], mockMode = false }) {
  if (mockMode) {
    return {
      ok: true,
      task: task || 'component',
      data: { component: component || 'tyre', condition: 'warning', issues: ['Mock issue'], recommendation: 'Mock check' },
      confidence: 'medium',
      error: null,
      isMock: true,
    };
  }

  const { data, error } = await supabase.functions.invoke('ai-agents', {
    body: {
      task,
      image_path: imagePath || '',
      component: component || '',
      items,
    },
  });

  if (error) {
    throw new Error(error.message || 'Failed to reach AI inspection service.');
  }

  if (!data || data.ok === false) {
    throw new Error(data?.error || 'AI analysis could not be completed.');
  }

  return data;
}
