import { Router } from 'express';
import {
  getServices,
  getServiceById,
  createService,
  updateServiceDraft,
  correctService,
  voidService,
} from '../controllers/supabaseController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('mechanic', 'admin'));

router.get('/', getServices);
router.get('/:id', getServiceById);
router.post('/', createService);
router.put('/:id', updateServiceDraft);
router.post('/:id/correct', correctService);
router.post('/:id/void', voidService);

export default router;
