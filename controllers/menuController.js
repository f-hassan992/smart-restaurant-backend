import { AppError } from '../utils/AppError.js';
import { validateMenuItem, parseId } from '../utils/validators.js';
import {
  getMenuItems, findMenuItemById, createMenuItem,
  updateMenuItemById, deleteMenuItemById,
} from '../models/menuModel.js';

// Public: list with optional filters (?category=Mains&search=chicken&dietary=Vegan&maxPrice=15).
export async function getMenu(req, res) {
  const { maxPrice } = req.query;
  if (maxPrice !== undefined && maxPrice !== '' && Number.isNaN(Number(maxPrice))) {
    throw new AppError('maxPrice must be a number', 400);
  }
  const items = await getMenuItems(req.query);
  res.json({ success: true, count: items.length, items });
}

export async function getMenuItem(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid menu item id', 400);

  const item = await findMenuItemById(id);
  if (!item) throw new AppError('Menu item not found', 404);
  res.json({ success: true, item });
}

export async function addMenuItem(req, res) {
  const problem = validateMenuItem(req.body);
  if (problem) throw new AppError(problem, 400);

  const { name, category, description = '', ingredients = [], price, dietary = [], available = true } = req.body;
  const id = await createMenuItem({
    name: name.trim(), category, description, ingredients, price: Number(price), dietary, available,
  });
  res.status(201).json({ success: true, item: await findMenuItemById(id) });
}

export async function editMenuItem(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid menu item id', 400);

  const problem = validateMenuItem(req.body, { partial: true });
  if (problem) throw new AppError(problem, 400);

  const current = await findMenuItemById(id);
  if (!current) throw new AppError('Menu item not found', 404);

  // Keep the old value for any field that was not sent.
  const updated = {
    name: req.body.name !== undefined ? String(req.body.name).trim() : current.name,
    category: req.body.category ?? current.category,
    description: req.body.description ?? current.description,
    ingredients: req.body.ingredients ?? current.ingredients,
    price: req.body.price !== undefined ? Number(req.body.price) : current.price,
    dietary: req.body.dietary ?? current.dietary,
    available: req.body.available ?? current.available,
  };

  await updateMenuItemById(id, updated);
  res.json({ success: true, item: await findMenuItemById(id) });
}

// Flips available <-> sold out.
export async function toggleAvailability(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid menu item id', 400);

  const current = await findMenuItemById(id);
  if (!current) throw new AppError('Menu item not found', 404);

  await updateMenuItemById(id, { ...current, available: !current.available });
  res.json({ success: true, item: await findMenuItemById(id) });
}

export async function removeMenuItem(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid menu item id', 400);

  const deleted = await deleteMenuItemById(id);
  if (!deleted) throw new AppError('Menu item not found', 404);
  res.json({ success: true, message: 'Menu item deleted' });
}