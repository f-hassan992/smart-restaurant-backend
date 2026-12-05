import { AppError } from '../utils/AppError.js';
import {
  validateEvent, validateBookingStatus, parseId, BOOKING_STATUSES,
} from '../utils/validators.js';
import {
  getEventById, getEventsByUser, getAllEvents, createEvent, updateEvent, setEventStatus,
} from '../models/eventModel.js';

async function loadEvent(req, { ownerOnly = false } = {}) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid event id', 400);

  const event = await getEventById(id);
  if (!event) throw new AppError('Event not found', 404);

  const isOwner = event.userId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  const allowed = ownerOnly ? isOwner : isOwner || isAdmin;
  if (!allowed) throw new AppError('You can only access your own events', 403);
  return event;
}

export async function placeEvent(req, res) {
  const { eventType, date, time, guests, menuSelection = [], requirements = '' } = req.body;

  const problem = validateEvent({ eventType, date, time, guests, menuSelection, requirements });
  if (problem) throw new AppError(problem, 400);

  const id = await createEvent({ userId: req.user.id, eventType, date, time, guests, menuSelection, requirements });
  res.status(201).json({ success: true, event: await getEventById(id) });
}

export async function getMyEvents(req, res) {
  const events = await getEventsByUser(req.user.id);
  res.json({ success: true, count: events.length, events });
}

export async function getEvents(req, res) {
  const { status } = req.query;
  if (status && !BOOKING_STATUSES.includes(status)) throw new AppError(validateBookingStatus(status), 400);

  const events = await getAllEvents(status);
  res.json({ success: true, count: events.length, events });
}

export async function getEvent(req, res) {
  res.json({ success: true, event: await loadEvent(req) });
}

export async function editEvent(req, res) {
  const current = await loadEvent(req, { ownerOnly: true });
  if (current.status === 'Cancelled') throw new AppError('A cancelled event cannot be changed', 409);

  const updated = {
    eventType: req.body.eventType ?? current.eventType,
    date: req.body.date ?? current.date,
    time: req.body.time ?? current.time,
    guests: req.body.guests ?? current.guests,
    menuSelection: req.body.menuSelection ?? current.menuSelection,
    requirements: req.body.requirements ?? current.requirements,
  };

  const problem = validateEvent(updated);
  if (problem) throw new AppError(problem, 400);

  await updateEvent(current.id, updated);
  res.json({ success: true, event: await getEventById(current.id) });
}

export async function cancelEvent(req, res) {
  const current = await loadEvent(req);
  await setEventStatus(current.id, 'Cancelled');
  res.json({ success: true, event: await getEventById(current.id) });
}

export async function changeEventStatus(req, res) {
  const current = await loadEvent(req);

  const problem = validateBookingStatus(req.body.status);
  if (problem) throw new AppError(problem, 400);

  await setEventStatus(current.id, req.body.status);
  res.json({ success: true, event: await getEventById(current.id) });
}