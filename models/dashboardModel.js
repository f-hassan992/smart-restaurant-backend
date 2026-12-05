// Read-only statistics for the admin dashboard.
import { pool } from '../config/db.js';

// table names here are fixed constants (never user input), so this is safe
async function countByStatus(table) {
  const [rows] = await pool.query(`SELECT status, COUNT(*) AS count FROM ${table} GROUP BY status`);
  return Object.fromEntries(rows.map((row) => [row.status, Number(row.count)]));
}

export async function getDashboardStats() {
  const [
    [[users]],
    [[menu]],
    [[orders]],
    [ordersPerDay],
    [popularItems],
    ordersByStatus,
    [[reservations]],
    reservationsByStatus,
    [[events]],
    eventsByStatus,
  ] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total,
                       SUM(role = 'customer') AS customers,
                       SUM(role = 'admin') AS admins
                FROM users`),
    pool.query(`SELECT COUNT(*) AS total, COALESCE(SUM(available = 1), 0) AS available
                FROM menu_items`),
    pool.query(`SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS revenue
                FROM orders WHERE status <> 'Cancelled'`),
    pool.query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day,
                       COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
                FROM orders
                WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND status <> 'Cancelled'
                GROUP BY day ORDER BY day`),
    pool.query(`SELECT m.id, m.name, SUM(oi.quantity) AS sold
                FROM order_items oi
                JOIN menu_items m ON m.id = oi.menu_item_id
                JOIN orders o ON o.id = oi.order_id
                WHERE o.status <> 'Cancelled'
                GROUP BY m.id, m.name
                ORDER BY sold DESC LIMIT 5`),
    countByStatus('orders'),
    pool.query(`SELECT COUNT(*) AS total,
                       COALESCE(SUM(reservation_date >= CURDATE() AND status <> 'Cancelled'), 0) AS upcoming
                FROM reservations`),
    countByStatus('reservations'),
    pool.query('SELECT COUNT(*) AS total FROM events'),
    countByStatus('events'),
  ]);

  return {
    users: {
      total: Number(users.total),
      customers: Number(users.customers || 0),
      admins: Number(users.admins || 0),
    },
    menu: { total: Number(menu.total), available: Number(menu.available) },
    orders: {
      total: Number(orders.total),
      revenue: Number(Number(orders.revenue).toFixed(2)),
      byStatus: ordersByStatus,
      lastSevenDays: ordersPerDay.map((row) => ({
        day: row.day,
        orders: Number(row.orders),
        revenue: Number(Number(row.revenue).toFixed(2)),
      })),
      popularItems: popularItems.map((row) => ({ id: row.id, name: row.name, sold: Number(row.sold) })),
    },
    reservations: {
      total: Number(reservations.total),
      upcoming: Number(reservations.upcoming),
      byStatus: reservationsByStatus,
    },
    events: { total: Number(events.total), byStatus: eventsByStatus },
  };
}