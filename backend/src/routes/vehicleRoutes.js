import { Router } from 'express';
import {
  searchVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  archiveVehicle,
} from '../controllers/vehicleController.js';

const router = Router();

router.get('/', searchVehicles);
router.get('/:id', getVehicleById);
router.post('/', createVehicle);
router.put('/:id', updateVehicle);
router.post('/:id/archive', archiveVehicle);

export default router;
