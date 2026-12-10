import { Router } from 'express';
import { getAllCustomers, getCustomerById, createCustomer } from '../controllers/customerController.js';

const router = Router();

router.get('/', getAllCustomers);
router.get('/:id', getCustomerById);
router.post('/', createCustomer);

export default router;
