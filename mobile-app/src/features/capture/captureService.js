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
 * Calls the `ai-agents` Supabase Edge Function, or returns clearly labelled
 * mock data when `mockMode` is explicitly enabled (off by default).
 */
export async function invokeAiAgent({ task, imagePath, imageBase64, component, items = [], mockMode = false }) {
  if (mockMode) {
    return getMockAiResponse({ task, component });
  }

  const { data, error } = await supabase.functions.invoke('ai-agents', {
    body: {
      task,
      image_path: imagePath || '',
      ...(imageBase64 ? { image_base64: imageBase64 } : {}),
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

function getMockAiResponse({ task, component }) {
  switch (task) {
    case 'plate':
      return {
        ok: true,
        task: 'plate',
        data: { registration_number: 'GJ01AB1234' },
        confidence: 'high',
        error: null,
        isMock: true,
      };
    case 'odometer':
      return {
        ok: true,
        task: 'odometer',
        data: { km: 42850 },
        confidence: 'medium',
        error: null,
        isMock: true,
      };
    case 'component':
      return {
        ok: true,
        task: 'component',
        data: {
          component: component || 'tyre',
          condition: 'warning',
          issues: ['Mock: Minor wear detected'],
          recommendation: 'Mock: Schedule routine check.',
        },
        confidence: 'medium',
        error: null,
        isMock: true,
      };
    case 'bill':
      return {
        ok: true,
        task: 'bill',
        data: {
          service_date: new Date().toISOString().slice(0, 10),
          items: [{ description: 'Mock: Oil & Filter Change', cost: 2500 }],
          total_cost: 2500,
        },
        confidence: 'high',
        error: null,
        isMock: true,
      };
    case 'advice':
    default:
      return {
        ok: true,
        task: task || 'advice',
        data: {
          summary: 'Mock: Overall vehicle condition is fair.',
          actions: ['Mock: Check tyre pressure'],
        },
        confidence: 'medium',
        error: null,
        isMock: true,
      };
  }
}
