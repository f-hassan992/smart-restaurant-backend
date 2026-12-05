import { Router } from 'express';
import { register, login, me, session, logout } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);
router.get('/session', protect, session);
router.post('/logout', protect, logout);

export default router;