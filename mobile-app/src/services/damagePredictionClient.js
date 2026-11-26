// Calls the backend's photo damage-classification endpoint.
// This endpoint doesn't exist on the backend yet (the DL model is still
// being trained) — until it's live, every call below fails gracefully and
// each photo is simply marked "Pending — model not connected yet" so the
// rest of this screen keeps working. Once the backend route is added,
// nothing here needs to change.

// TODO: point this at the real backend once it's deployed/reachable from
// the phone (e.g. your computer's LAN IP while developing: http://192.168.x.x:5000)
const PREDICT_URL = 'http://localhost:5000/api/predict/damage';

export async function classifyDamagePhoto(photoUri) {
  try {
    const formData = new FormData();
    formData.append('photo', {
      uri: photoUri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    });

    const response = await fetch(PREDICT_URL, {
      method: 'POST',
      body: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    // Expected shape once the backend route exists:
    // { label: 'dent', confidence: 0.93, all_scores: { ... } }
    return { status: 'done', label: data.label, confidence: data.confidence };
  } catch (err) {
    // Model/backend not reachable yet — not an error the mechanic needs to see,
    // just means this photo isn't auto-classified yet.
    return { status: 'pending', label: null, confidence: null };
  }
}
