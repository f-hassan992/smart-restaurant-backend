import { Router } from 'express';
import {
  placeReservation, getMyReservations, getReservations, getReservation,
  editReservation, cancelReservation, changeReservationStatus,
} from '../controllers/reservationController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/', placeReservation);
router.get('/my', getMyReservations);                          // BEFORE '/:id'
router.get('/', adminOnly, getReservations);
router.get('/:id', getReservation);
router.put('/:id', editReservation);
router.delete('/:id', cancelReservation);
router.put('/:id/status', adminOnly, changeReservationStatus);

export default router;