import { Router } from 'express';
import {
  getInspections,
  getInspectionById,
  updateDraftInspection as saveDraft,
  createInspection as submitInspection,
  amendInspection,
  voidInspection,
} from '../controllers/supabaseController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('mechanic', 'admin'));

router.get('/', getInspections);
router.get('/:id', getInspectionById);
router.post('/draft', saveDraft);
router.post('/submit', submitInspection);
router.post('/:id/amend', amendInspection);
router.post('/:id/void', voidInspection);

export default router;