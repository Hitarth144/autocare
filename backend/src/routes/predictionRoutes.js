import { Router } from 'express';
import multer from 'multer';
import { predictDamage } from '../controllers/predictionController.js';

// Photos are classified in memory (never written to disk) — small, one-off
// requests, so this keeps things simple.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per photo
});

const router = Router();

// POST /api/predict/damage  (multipart/form-data, field name: "photo")
router.post('/damage', upload.single('photo'), predictDamage);

export default router;
