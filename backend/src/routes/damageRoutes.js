import express from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

const ROBOFLOW_MODEL = 'vehicle-damage-detection-nuiry/2';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/**
 * POST /api/damage/detect
 * Accepts either multipart/form-data (`image` file) or JSON (`imageBase64`).
 * Proxies to Roboflow Hosted Inference API using process.env.ROBOFLOW_API_KEY.
 * Does not persist anything to the database.
 */
router.post('/detect', authenticate, requireRole('mechanic', 'admin'), upload.single('image'), async (req, res) => {
  try {
    const apiKey = process.env.ROBOFLOW_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: 'ROBOFLOW_API_KEY is not configured on the server.',
      });
    }

    let base64Image = req.body?.imageBase64 || '';
    if (req.file?.buffer) {
      base64Image = req.file.buffer.toString('base64');
    }

    if (!base64Image) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an image file or imageBase64 payload.',
      });
    }

    // Strip data URI prefix if present
    base64Image = base64Image.replace(/^data:image\/\w+;base64,/, '');
    const base64Padding = base64Image.endsWith('==') ? 2 : base64Image.endsWith('=') ? 1 : 0;
    const imageBytes = Math.floor((base64Image.length * 3) / 4) - base64Padding;
    const validBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64Image);

    if (!validBase64) {
      return res.status(400).json({ success: false, message: 'imageBase64 must contain valid Base64 data.' });
    }
    if (imageBytes > MAX_IMAGE_BYTES) {
      return res.status(413).json({ success: false, message: 'Image exceeds the 10 MB damage detection limit.' });
    }

    console.info(`[DamageDetection] Image received: ${imageBytes} bytes.`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    let rfRes;
    try {
      console.info(`[DamageDetection] Roboflow request started for ${ROBOFLOW_MODEL}.`);
      rfRes = await fetch(`https://serverless.roboflow.com/${ROBOFLOW_MODEL}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: base64Image,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!rfRes.ok) {
      const errText = await rfRes.text();
      console.error(`[DamageDetection] Roboflow response ${rfRes.status}: ${errText.slice(0, 300)}`);
      return res.status(rfRes.status).json({
        success: false,
        message: `Roboflow API error (${rfRes.status}): ${errText.slice(0, 200)}`,
      });
    }

    const rfData = await rfRes.json();
    const predictions = Array.isArray(rfData.predictions)
      ? rfData.predictions.map((p) => ({
          class: p.class,
          confidence: Number((p.confidence * 100).toFixed(1)),
          x: p.x,
          y: p.y,
          width: p.width,
          height: p.height,
        }))
      : [];

    const topConfidence = predictions.length > 0
      ? Math.max(...predictions.map((p) => p.confidence))
      : 0;
    console.info(`[DamageDetection] Predictions received: ${predictions.length}.`);

    return res.json({
      success: true,
      model: ROBOFLOW_MODEL,
      detectedCount: predictions.length,
      topConfidence,
      predictions,
      summary:
        predictions.length > 0
          ? `Detected ${predictions.length} damage region(s): ${[...new Set(predictions.map((p) => p.class))].join(', ')}.`
          : 'No vehicle damage detected in this image.',
    });
  } catch (err) {
    const isTimeout = err?.name === 'AbortError';
    console.error('[DamageDetection] Inference failure details:', err?.message || err);
    return res.status(isTimeout ? 504 : 500).json({
      success: false,
      message: isTimeout ? 'Roboflow damage inference timed out after 45 seconds.' : err.message || 'Failed to run vehicle damage detection.',
    });
  }
});

export default router;
