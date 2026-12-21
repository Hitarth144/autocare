import { classifyDamageImage, InvalidDamagePhotoError } from '../services/damageClassifier.js';

export async function predictDamage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No photo uploaded. Send the image as multipart/form-data field "photo".',
      });
    }

    const result = await classifyDamageImage(req.file.buffer);

    res.json({
      success: true,
      label: result.label,
      confidence: result.confidence,
      all_scores: result.all_scores,
    });
  } catch (err) {
    if (err instanceof InvalidDamagePhotoError) {
      return res.status(422).json({ success: false, message: err.message });
    }

    console.error('[predictDamage] failed:', err);
    res.status(500).json({
      success: false,
      message: 'Damage prediction failed.',
      error: err.message,
    });
  }
}
