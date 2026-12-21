import { Router } from 'express';
import { getAuditLogs } from '../controllers/supabaseController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

router.get('/', getAuditLogs);

export default router;
