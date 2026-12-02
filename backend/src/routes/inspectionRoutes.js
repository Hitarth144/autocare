import { Router } from 'express';
import {
  getInspections,
  getInspectionById,
  createInspection,
  saveDraft,
  submitInspection,
  updateDraftInspection,
  amendInspection,
  voidInspection,
} from '../controllers/inspectionController.js';

const router = Router();

router.get('/', getInspections);
router.get('/:id', getInspectionById);
router.post('/', createInspection);
router.post('/draft', saveDraft);
router.post('/submit', submitInspection);
router.put('/:id', updateDraftInspection);
router.post('/:id/amend', amendInspection);
router.post('/:id/void', voidInspection);

export default router;
