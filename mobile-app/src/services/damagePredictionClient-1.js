// Calls the backend's photo damage-classification endpoint.

// TODO: point this at the real backend once it's deployed/reachable from
// the phone (e.g. your computer's LAN IP while developing: http://172.20.10.2:5000)
const PREDICT_URL = 'http://172.20.10.2:5000/api/predict/damage';

export async function classifyDamagePhoto(photoUri) {
  try {
    // Convert the local photo URI into a real Blob — newer React Native
    // (New Architecture) rejects the old { uri, name, type } shorthand with
    // "Unsupported FormDataPart implementation", so we read the file via
    // fetch() first and attach an actual Blob instead.
    const fileResponse = await fetch(photoUri);
    const fileBlob = await fileResponse.blob();

    const formData = new FormData();
    formData.append('photo', fileBlob, 'photo.jpg');

    const response = await fetch(PREDICT_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    // Expected shape: { label: 'dent', confidence: 0.93, all_scores: { ... } }
    return { status: 'done', label: data.label, confidence: data.confidence };
  } catch (err) {
    console.error('[classifyDamagePhoto] ERROR:', err.message || err);
    return { status: 'pending', label: null, confidence: null };
  }
}