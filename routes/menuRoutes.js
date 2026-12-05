import { Router } from 'express';
import {
  getMenu, getMenuItem, addMenuItem, editMenuItem, toggleAvailability, removeMenuItem,
} from '../controllers/menuController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

// Public: customers can browse the menu without logging in.
router.get('/', getMenu);
router.get('/:id', getMenuItem);

// Admin only: manage the menu.
router.post('/', protect, adminOnly, addMenuItem);
router.put('/:id', protect, adminOnly, editMenuItem);
router.patch('/:id/availability', protect, adminOnly, toggleAvailability);
router.delete('/:id', protect, adminOnly, removeMenuItem);

export default router;