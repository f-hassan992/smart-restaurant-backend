// Database queries for reservations (with table assignment).
import { pool } from '../config/db.js';

const BOOKING_SECONDS = 2 * 60 * 60; // a booking blocks its table for 2 hours

const SELECT_RESERVATION = `
  SELECT r.id, r.user_id, r.table_id, t.table_number,
         DATE_FORMAT(r.reservation_date, '%Y-%m-%d') AS reservation_date,
         TIME_FORMAT(r.reservation_time, '%H:%i') AS reservation_time,
         r.guests, r.type, r.status, r.created_at
  FROM reservations r
  JOIN restaurant_tables t ON t.id = r.table_id`;

function formatReservation(row) {
  return {
    id: row.id,
    userId: row.user_id,
    tableId: row.table_id,
    tableNumber: row.table_number,
    date: row.reservation_date,
    time: row.reservation_time,
    guests: row.guests,
    type: row.type,
    status: row.status,
    createdAt: row.created_at,
  };
}

// Finds the smallest table that fits the guests and has no overlapping booking.
// excludeId lets an edited reservation ignore itself.
async function findFreeTable(db, { date, time, guests, excludeId = 0 }) {
  const [rows] = await db.query(
    `SELECT t.id FROM restaurant_tables t
     WHERE t.capacity >= ?
       AND NOT EXISTS (
         SELECT 1 FROM reservations r
         WHERE r.table_id = t.id
           AND r.reservation_date = ?
           AND r.status <> 'Cancelled'
           AND r.id <> ?
           AND ABS(TIME_TO_SEC(r.reservation_time) - TIME_TO_SEC(?)) < ?
       )
     ORDER BY t.capacity, t.table_number
     LIMIT 1`,
    [guests, date, excludeId, time, BOOKING_SECONDS]
  );
  return rows[0] ? rows[0].id : null;
}

export async function getReservationById(id) {
  const [rows] = await pool.query(`${SELECT_RESERVATION} WHERE r.id = ?`, [id]);
  return rows[0] ? formatReservation(rows[0]) : undefined;
}

export async function getReservationsByUser(userId) {
  const [rows] = await pool.query(
    `${SELECT_RESERVATION} WHERE r.user_id = ? ORDER BY r.reservation_date DESC, r.reservation_time DESC`,
    [userId]
  );
  return rows.map(formatReservation);
}

export async function getAllReservations({ status, date } = {}) {
  let sql = `${SELECT_RESERVATION} WHERE 1 = 1`;
  const params = [];
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  if (date) { sql += ' AND r.reservation_date = ?'; params.push(date); }
  sql += ' ORDER BY r.reservation_date DESC, r.reservation_time DESC';

  const [rows] = await pool.query(sql, params);
  return rows.map(formatReservation);
}

// Returns the new id, or null when no table is free.
export async function createReservation({ userId, date, time, guests, type }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM restaurant_tables FOR UPDATE'); // lock: one booking at a time

    const tableId = await findFreeTable(connection, { date, time, guests });
    if (!tableId) {
      await connection.rollback();
      return null;
    }

    const [result] = await connection.query(
      `INSERT INTO reservations (user_id, table_id, reservation_date, reservation_time, guests, type)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, tableId, date, time, guests, type]
    );
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Changes date/time/guests/type, picks a table again, and returns false if none is free.
export async function updateReservation(id, { date, time, guests, type }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM restaurant_tables FOR UPDATE');

    const tableId = await findFreeTable(connection, { date, time, guests, excludeId: id });
    if (!tableId) {
      await connection.rollback();
      return false;
    }

    await connection.query(
      `UPDATE reservations
       SET table_id = ?, reservation_date = ?, reservation_time = ?, guests = ?, type = ?, status = 'Pending'
       WHERE id = ?`,
      [tableId, date, time, guests, type, id]
    );
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function setReservationStatus(id, status) {
  await pool.query('UPDATE reservations SET status = ? WHERE id = ?', [status, id]);
}