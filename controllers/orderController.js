import { AppError } from '../utils/AppError.js';
import {
  validateOrder, validateOrderItems, validateOrderStatus, parseId, ORDER_STATUSES,
} from '../utils/validators.js';
import {
  getMenuItemsByIds, getOrderById, getOrdersByUser, getAllOrders,
  createOrder, replaceOrderItems, updateOrderStatus,
} from '../models/orderModel.js';

// Checks every dish exists and is available, and takes name + price from the database.
async function buildLines(items) {
  const dishes = await getMenuItemsByIds(items.map((item) => item.menuItemId));

  return items.map((item) => {
    const dish = dishes.find((d) => d.id === item.menuItemId);
    if (!dish) throw new AppError(`Menu item ${item.menuItemId} does not exist`, 400);
    if (!dish.available) throw new AppError(`${dish.name} is currently sold out`, 400);
    return { menuItemId: dish.id, name: dish.name, unitPrice: dish.price, quantity: item.quantity };
  });
}

const calculateTotal = (lines) =>
  Math.round(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0) * 100) / 100;

export async function placeOrder(req, res) {
  const problem = validateOrder(req.body);
  if (problem) throw new AppError(problem, 400);

  const { orderType, customerName, phone, address, items } = req.body;
  const lines = await buildLines(items);

  const id = await createOrder({
    userId: req.user.id,
    orderType,
    customerName: customerName.trim(),
    phone: String(phone).trim(),
    address: orderType === 'delivery' ? address.trim() : null,
    lines,
    total: calculateTotal(lines),
  });

  res.status(201).json({ success: true, order: await getOrderById(id) });
}

export async function getMyOrders(req, res) {
  const orders = await getOrdersByUser(req.user.id);
  res.json({ success: true, count: orders.length, orders });
}

export async function getOrder(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid order id', 400);

  const order = await getOrderById(id);
  if (!order) throw new AppError('Order not found', 404);

  // Customers can only see their own orders; admins can see all.
  if (req.user.role !== 'admin' && order.userId !== req.user.id) {
    throw new AppError('You can only view your own orders', 403);
  }
  res.json({ success: true, order });
}

// The owner changes dishes/quantities (a dish that is not sent is removed).
export async function updateOrderItems(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid order id', 400);

  const order = await getOrderById(id);
  if (!order) throw new AppError('Order not found', 404);
  if (order.userId !== req.user.id) throw new AppError('You can only change your own orders', 403);
  if (order.status !== 'Received') {
    throw new AppError('This order is already being prepared and can no longer be changed', 409);
  }

  const problem = validateOrderItems(req.body.items);
  if (problem) throw new AppError(problem, 400);

  const lines = await buildLines(req.body.items);
  await replaceOrderItems(id, lines, calculateTotal(lines));
  res.json({ success: true, order: await getOrderById(id) });
}

// Admin: all orders, optional ?status=Preparing
export async function getOrders(req, res) {
  const { status } = req.query;
  if (status && !ORDER_STATUSES.includes(status)) {
    throw new AppError(validateOrderStatus(status), 400);
  }
  const orders = await getAllOrders(status);
  res.json({ success: true, count: orders.length, orders });
}

// Admin: Received -> Preparing -> Ready -> Delivered
export async function setOrderStatus(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid order id', 400);

  const problem = validateOrderStatus(req.body.status);
  if (problem) throw new AppError(problem, 400);

  const order = await getOrderById(id);
  if (!order) throw new AppError('Order not found', 404);

  await updateOrderStatus(id, req.body.status);
  res.json({ success: true, order: await getOrderById(id) });
}