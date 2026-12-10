import { Router } from 'express';
import {
  getOwnerVehicles,
  getOwnerVehicleDashboard,
  getOwnerVehicleTrends,
  getOwnerVehicleHistory,
  getOwnerVehicleAlerts,
  updateOwnerProfile,
} from '../controllers/ownerController.js';

const router = Router();

router.get('/vehicles', getOwnerVehicles);
router.get('/vehicles/:id/dashboard', getOwnerVehicleDashboard);
router.get('/vehicles/:id/trends', getOwnerVehicleTrends);
router.get('/vehicles/:id/history', getOwnerVehicleHistory);
router.get('/vehicles/:id/alerts', getOwnerVehicleAlerts);
router.put('/profile', updateOwnerProfile);

export default router;
