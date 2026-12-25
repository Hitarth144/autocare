import { Router } from 'express';
import multer from 'multer';
import { predictDamage } from '../controllers/predictionController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

// Photos are classified in memory (never written to disk) — small, one-off
// requests, so this keeps things simple.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per photo
});

const router = Router();

// POST /api/predict/damage  (multipart/form-data, field name: "photo")
router.post('/damage', authenticate, requireRole('mechanic', 'admin'), upload.single('photo'), predictDamage);

router.use('/damage', (err, req, res, next) => {
  if (!(err instanceof multer.MulterError)) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'Photo exceeds the 10 MB upload limit.' });
  }
  return res.status(400).json({ success: false, message: 'Invalid photo upload.' });
});

export default router;
