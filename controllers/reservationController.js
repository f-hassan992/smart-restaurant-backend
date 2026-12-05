import { AppError } from '../utils/AppError.js';
import {
  validateReservation, validateBookingStatus, parseId, BOOKING_STATUSES,
} from '../utils/validators.js';
import {
  getReservationById, getReservationsByUser, getAllReservations,
  createReservation, updateReservation, setReservationStatus,
} from '../models/reservationModel.js';

const NO_TABLE = 'No table is available at that time for this number of guests. Please choose another time.';

// Finds the reservation and checks who may use it (ownerOnly = admins are not allowed).
async function loadReservation(req, { ownerOnly = false } = {}) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid reservation id', 400);

  const reservation = await getReservationById(id);
  if (!reservation) throw new AppError('Reservation not found', 404);

  const isOwner = reservation.userId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  const allowed = ownerOnly ? isOwner : isOwner || isAdmin;
  if (!allowed) throw new AppError('You can only access your own reservations', 403);
  return reservation;
}

export async function placeReservation(req, res) {
  const { date, time, guests, type = 'Regular' } = req.body;

  const problem = validateReservation({ date, time, guests, type });
  if (problem) throw new AppError(problem, 400);

  const id = await createReservation({ userId: req.user.id, date, time, guests, type });
  if (!id) throw new AppError(NO_TABLE, 409);

  res.status(201).json({ success: true, reservation: await getReservationById(id) });
}

export async function getMyReservations(req, res) {
  const reservations = await getReservationsByUser(req.user.id);
  res.json({ success: true, count: reservations.length, reservations });
}

export async function getReservations(req, res) {
  const { status, date } = req.query;
  if (status && !BOOKING_STATUSES.includes(status)) throw new AppError(validateBookingStatus(status), 400);

  const reservations = await getAllReservations({ status, date });
  res.json({ success: true, count: reservations.length, reservations });
}

export async function getReservation(req, res) {
  res.json({ success: true, reservation: await loadReservation(req) });
}

export async function editReservation(req, res) {
  const current = await loadReservation(req, { ownerOnly: true });
  if (current.status === 'Cancelled') throw new AppError('A cancelled reservation cannot be changed', 409);

  // Keep the old value for any field that was not sent.
  const updated = {
    date: req.body.date ?? current.date,
    time: req.body.time ?? current.time,
    guests: req.body.guests ?? current.guests,
    type: req.body.type ?? current.type,
  };

  const problem = validateReservation(updated);
  if (problem) throw new AppError(problem, 400);

  const done = await updateReservation(current.id, updated);
  if (!done) throw new AppError(NO_TABLE, 409);

  res.json({ success: true, reservation: await getReservationById(current.id) });
}

// DELETE = cancel (the row stays, with status 'Cancelled', so the history is kept).
export async function cancelReservation(req, res) {
  const current = await loadReservation(req);
  await setReservationStatus(current.id, 'Cancelled');
  res.json({ success: true, reservation: await getReservationById(current.id) });
}

// Admin: Pending / Approved / Cancelled
export async function changeReservationStatus(req, res) {
  const current = await loadReservation(req);

  const problem = validateBookingStatus(req.body.status);
  if (problem) throw new AppError(problem, 400);

  // A cancelled booking freed its table, so it cannot be brought back.
  if (current.status === 'Cancelled' && req.body.status !== 'Cancelled') {
    throw new AppError('A cancelled reservation cannot be reopened. The customer should book again.', 409);
  }

  await setReservationStatus(current.id, req.body.status);
  res.json({ success: true, reservation: await getReservationById(current.id) });
}