// Database queries for orders and order_items.
import { pool } from '../config/db.js';

// Gets name, price and availability of the requested dishes.
export async function getMenuItemsByIds(ids) {
  const [rows] = await pool.query(
    'SELECT id, name, price, available FROM menu_items WHERE id IN (?)',
    [ids]
  );
  return rows.map((row) => ({ ...row, price: Number(row.price), available: Boolean(row.available) }));
}

// Joins orders with their items and renames the columns for the API.
async function attachItems(orderRows) {
  if (orderRows.length === 0) return [];

  const ids = orderRows.map((order) => order.id);
  const [itemRows] = await pool.query(
    `SELECT order_id, menu_item_id, item_name, unit_price, quantity
     FROM order_items WHERE order_id IN (?) ORDER BY id`,
    [ids]
  );

  return orderRows.map((order) => ({
    id: order.id,
    userId: order.user_id,
    orderType: order.order_type,
    status: order.status,
    customerName: order.customer_name,
    phone: order.phone,
    address: order.address,
    total: Number(order.total),
    createdAt: order.created_at,
    items: itemRows
      .filter((item) => item.order_id === order.id)
      .map((item) => ({
        menuItemId: item.menu_item_id,
        name: item.item_name,
        unitPrice: Number(item.unit_price),
        quantity: item.quantity,
      })),
  }));
}

export async function getOrderById(id) {
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
  const [order] = await attachItems(rows);
  return order;
}

export async function getOrdersByUser(userId) {
  const [rows] = await pool.query('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [userId]);
  return attachItems(rows);
}

export async function getAllOrders(status) {
  const [rows] = status
    ? await pool.query('SELECT * FROM orders WHERE status = ? ORDER BY id DESC', [status])
    : await pool.query('SELECT * FROM orders ORDER BY id DESC');
  return attachItems(rows);
}

// Saves the order and all its items together (transaction).
export async function createOrder({ userId, orderType, customerName, phone, address, lines, total }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO orders (user_id, order_type, customer_name, phone, address, total)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, orderType, customerName, phone, address || null, total]
    );

    const rows = lines.map((line) => [result.insertId, line.menuItemId, line.name, line.unitPrice, line.quantity]);
    await connection.query(
      'INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity) VALUES ?',
      [rows]
    );

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback(); // undo everything if one step fails
    throw error;
  } finally {
    connection.release();
  }
}

// Replaces the item list of an order and updates the total (transaction).
export async function replaceOrderItems(orderId, lines, total) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query('DELETE FROM order_items WHERE order_id = ?', [orderId]);
    const rows = lines.map((line) => [orderId, line.menuItemId, line.name, line.unitPrice, line.quantity]);
    await connection.query(
      'INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity) VALUES ?',
      [rows]
    );
    await connection.query('UPDATE orders SET total = ? WHERE id = ?', [total, orderId]);

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateOrderStatus(id, status) {
  await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
}