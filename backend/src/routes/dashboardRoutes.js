import { Router } from 'express';
import { getDashboardStats } from '../controllers/supabaseController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('mechanic', 'admin'));

router.get('/stats', getDashboardStats);

export default router;
