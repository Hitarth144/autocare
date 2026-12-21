import { Router } from 'express';
import {
  searchVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  archiveVehicle,
} from '../controllers/supabaseController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('mechanic', 'admin'));

router.get('/', searchVehicles);
router.get('/:id', getVehicleById);
router.post('/', createVehicle);
router.put('/:id', updateVehicle);
router.post('/:id/archive', archiveVehicle);

export default router;
