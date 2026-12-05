import { Router } from 'express';
import {
  placeOrder, getMyOrders, getOrder, updateOrderItems, getOrders, setOrderStatus,
} from '../controllers/orderController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect); // every order route needs login

router.post('/', placeOrder);
router.get('/my', getMyOrders);                    // must be BEFORE '/:id'
router.get('/', adminOnly, getOrders);
router.get('/:id', getOrder);
router.put('/:id/items', updateOrderItems);
router.put('/:id/status', adminOnly, setOrderStatus);

export default router;