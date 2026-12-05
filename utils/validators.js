// Simple validation helpers. Each returns an error message, or null if valid.
export function validateRegister({ name, email, password }) {
  if (!name || !name.trim()) return 'Name is required';
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return 'A valid email is required';
  if (!password || password.length < 6) return 'Password must be at least 6 characters';
  return null;
}

const DIETARY_OPTIONS = ['', 'Vegetarian', 'Vegan', 'Gluten-Free'];
const ROLES = ['customer', 'admin'];

// Only checks the fields that were sent.
export function validateUserUpdate({ name, dietary, role }) {
  if (name !== undefined && !String(name).trim()) return 'Name cannot be empty';
  if (dietary !== undefined && !DIETARY_OPTIONS.includes(dietary)) {
    return 'Dietary must be one of: Vegetarian, Vegan, Gluten-Free (or empty)';
  }
  if (role !== undefined && !ROLES.includes(role)) return 'Role must be customer or admin';
  return null;
}

// Checks that an id from the URL is a positive whole number.
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
const CATEGORIES = ['Starters', 'Mains', 'Desserts', 'Beverages'];
const DIETARY_TAGS = ['Vegetarian', 'Vegan', 'Gluten-Free'];

// For POST all main fields are required; for PUT (partial) only sent fields are checked.
export function validateMenuItem(body, { partial = false } = {}) {
  const { name, category, price, ingredients, dietary, available, description } = body;

  if ((!partial || name !== undefined) && (!name || !String(name).trim())) {
    return 'Name is required';
  }
  if ((!partial || category !== undefined) && !CATEGORIES.includes(category)) {
    return `Category must be one of: ${CATEGORIES.join(', ')}`;
  }
  if (!partial || price !== undefined) {
    const number = Number(price);
    if (price === undefined || price === null || price === '' || !Number.isFinite(number) || number <= 0) {
      return 'Price must be a number greater than 0';
    }
    if (number > 1000) return 'Price is too high';
  }
  if (ingredients !== undefined &&
      (!Array.isArray(ingredients) || ingredients.some((item) => typeof item !== 'string'))) {
    return 'Ingredients must be a list of text';
  }
  if (dietary !== undefined &&
      (!Array.isArray(dietary) || dietary.some((tag) => !DIETARY_TAGS.includes(tag)))) {
    return 'Dietary must be a list of: Vegetarian, Vegan, Gluten-Free';
  }
  if (available !== undefined && typeof available !== 'boolean') {
    return 'Available must be true or false';
  }
  if (description !== undefined && typeof description !== 'string') {
    return 'Description must be text';
  }
  return null;
}
const ORDER_TYPES = ['delivery', 'pickup'];
export const ORDER_STATUSES = ['Received', 'Preparing', 'Ready', 'Delivered'];
const MAX_QUANTITY = 20;

// items = [{ menuItemId: 3, quantity: 2 }, ...]
export function validateOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) return 'Order must contain at least one item';

  for (const item of items) {
    if (!Number.isInteger(item.menuItemId) || item.menuItemId < 1) {
      return 'Each item needs a valid menuItemId';
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
      return `Quantity must be a whole number between 1 and ${MAX_QUANTITY}`;
    }
  }

  const ids = items.map((item) => item.menuItemId);
  if (new Set(ids).size !== ids.length) {
    return 'Each dish can appear only once; change its quantity instead';
  }
  return null;
}

export function validateOrder({ orderType, customerName, phone, address, items }) {
  if (!ORDER_TYPES.includes(orderType)) return "Order type must be 'delivery' or 'pickup'";
  if (!customerName || !String(customerName).trim()) return 'Customer name is required';
  if (!phone || !String(phone).trim()) return 'Phone is required';
  if (orderType === 'delivery' && (!address || !String(address).trim())) {
    return 'Address is required for delivery';
  }
  return validateOrderItems(items);
}

export function validateOrderStatus(status) {
  return ORDER_STATUSES.includes(status)
    ? null
    : `Status must be one of: ${ORDER_STATUSES.join(', ')}`;
}
// ---- Reservations and events ----
const RESERVATION_TYPES = ['Regular', 'Birthday', 'Corporate', 'Other'];
const EVENT_TYPES = ['Birthday', 'Corporate', 'Anniversary', 'Other'];
export const BOOKING_STATUSES = ['Pending', 'Approved', 'Cancelled'];
const OPEN_TIME = '11:00';
const CLOSE_TIME = '21:00';

// date = 'YYYY-MM-DD', time = 'HH:MM' (24-hour)
export function validateDateTime(date, time) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Date must be in the format YYYY-MM-DD';
  }
  const [year, month, day] = date.split('-').map(Number);
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
    return 'Date is not a valid calendar date';
  }
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return 'Time must be in the format HH:MM (24-hour)';
  }
  if (time < OPEN_TIME || time > CLOSE_TIME) {
    return `The restaurant is open from ${OPEN_TIME} to ${CLOSE_TIME}`;
  }
  const [hour, minute] = time.split(':').map(Number);
  if (new Date(year, month - 1, day, hour, minute) < new Date()) {
    return 'Date and time must be in the future';
  }
  return null;
}

export function validateReservation({ date, time, guests, type }) {
  const problem = validateDateTime(date, time);
  if (problem) return problem;
  if (!Number.isInteger(guests) || guests < 1 || guests > 12) {
    return 'Guests must be a whole number between 1 and 12';
  }
  if (!RESERVATION_TYPES.includes(type)) {
    return `Type must be one of: ${RESERVATION_TYPES.join(', ')}`;
  }
  return null;
}

export function validateEvent({ eventType, date, time, guests, menuSelection, requirements }) {
  if (!EVENT_TYPES.includes(eventType)) {
    return `Event type must be one of: ${EVENT_TYPES.join(', ')}`;
  }
  const problem = validateDateTime(date, time);
  if (problem) return problem;
  if (!Number.isInteger(guests) || guests < 1 || guests > 100) {
    return 'Guests must be a whole number between 1 and 100';
  }
  if (menuSelection !== undefined &&
      (!Array.isArray(menuSelection) || menuSelection.some((dish) => typeof dish !== 'string'))) {
    return 'Menu selection must be a list of dish names';
  }
  if (requirements !== undefined && (typeof requirements !== 'string' || requirements.length > 500)) {
    return 'Requirements must be text (maximum 500 characters)';
  }
  return null;
}

export function validateBookingStatus(status) {
  return BOOKING_STATUSES.includes(status)
    ? null
    : `Status must be one of: ${BOOKING_STATUSES.join(', ')}`;
}