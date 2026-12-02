import { Router } from 'express';
import {
  getMechanics,
  getMechanicById,
  getMechanicJobs,
  updateMechanicJobStatus,
} from '../controllers/mechanicController.js';

const router = Router();

router.get('/', getMechanics);
router.get('/:id', getMechanicById);
router.get('/:code/jobs', getMechanicJobs);
router.put('/:code/jobs/:vehicleId/status', updateMechanicJobStatus);

export default router;
