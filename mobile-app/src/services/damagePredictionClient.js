// Calls the backend's photo damage-classification endpoint.

// TODO: point this at the real backend once it's deployed/reachable from
// the phone (e.g. your computer's LAN IP while developing: http://10.194.1.60:5000)
const PREDICT_URL = 'http://10.194.1.60:5000/api/predict/damage';

export async function classifyDamagePhoto(photoUri) {
  // Step 1: convert the local photo URI into a real Blob — newer React Native
  // (New Architecture) rejects the old { uri, name, type } shorthand with
  // "Unsupported FormDataPart implementation", so we read the file via
  // fetch() first and attach an actual Blob instead. This step is purely
  // local (no network) — logged separately so a failure here is never
  // confused with a backend connectivity problem.
  let fileBlob;
  try {
    const fileResponse = await fetch(photoUri);
    fileBlob = await fileResponse.blob();
  } catch (err) {
    console.error('[classifyDamagePhoto] LOCAL FILE READ ERROR:', err.message || err);
    return { status: 'pending', label: null, confidence: null };
  }

  // Step 2: upload the blob to the backend.
  try {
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
    console.error('[classifyDamagePhoto] UPLOAD ERROR:', err.message || err);
    return { status: 'pending', label: null, confidence: null };
  }
}