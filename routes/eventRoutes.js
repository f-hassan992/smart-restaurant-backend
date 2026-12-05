import { Router } from 'express';
import {
  placeEvent, getMyEvents, getEvents, getEvent, editEvent, cancelEvent, changeEventStatus,
} from '../controllers/eventController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/', placeEvent);
router.get('/my', getMyEvents);                                // BEFORE '/:id'
router.get('/', adminOnly, getEvents);
router.get('/:id', getEvent);
router.put('/:id', editEvent);
router.delete('/:id', cancelEvent);
router.put('/:id/status', adminOnly, changeEventStatus);

export default router;