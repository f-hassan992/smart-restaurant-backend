import { Router } from 'express';
import {
  updateProfile, getUsers, getUser, createUserByAdmin, updateUser, removeUser,
} from '../controllers/userController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect);                    // everything below needs login
router.put('/profile', updateProfile);  // must be BEFORE '/:id'

router.use(adminOnly);                  // everything below is admin only
router.route('/').get(getUsers).post(createUserByAdmin);
router.route('/:id').get(getUser).put(updateUser).delete(removeUser);

export default router;