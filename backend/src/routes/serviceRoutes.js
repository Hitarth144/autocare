import { Router } from 'express';
import {
  getServices,
  getServiceById,
  createService,
  updateServiceDraft,
  correctService,
  voidService,
} from '../controllers/serviceController.js';

const router = Router();

router.get('/', getServices);
router.get('/:id', getServiceById);
router.post('/', createService);
router.put('/:id', updateServiceDraft);
router.post('/:id/correct', correctService);
router.post('/:id/void', voidService);

export default router;
