// Database queries for special events (birthdays, corporate gatherings, ...).
import { pool } from '../config/db.js';

const SELECT_EVENT = `
  SELECT id, user_id, event_type,
         DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
         TIME_FORMAT(event_time, '%H:%i') AS event_time,
         guests, menu_selection, requirements, status, created_at
  FROM events`;

function formatEvent(row) {
  return {
    id: row.id,
    userId: row.user_id,
    eventType: row.event_type,
    date: row.event_date,
    time: row.event_time,
    guests: row.guests,
    menuSelection: row.menu_selection ? JSON.parse(row.menu_selection) : [],
    requirements: row.requirements || '',
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function getEventById(id) {
  const [rows] = await pool.query(`${SELECT_EVENT} WHERE id = ?`, [id]);
  return rows[0] ? formatEvent(rows[0]) : undefined;
}

export async function getEventsByUser(userId) {
  const [rows] = await pool.query(
    `${SELECT_EVENT} WHERE user_id = ? ORDER BY event_date DESC, event_time DESC`,
    [userId]
  );
  return rows.map(formatEvent);
}

export async function getAllEvents(status) {
  const [rows] = status
    ? await pool.query(`${SELECT_EVENT} WHERE status = ? ORDER BY event_date DESC, event_time DESC`, [status])
    : await pool.query(`${SELECT_EVENT} ORDER BY event_date DESC, event_time DESC`);
  return rows.map(formatEvent);
}

export async function createEvent({ userId, eventType, date, time, guests, menuSelection, requirements }) {
  const [result] = await pool.query(
    `INSERT INTO events (user_id, event_type, event_date, event_time, guests, menu_selection, requirements)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, eventType, date, time, guests, JSON.stringify(menuSelection), requirements]
  );
  return result.insertId;
}

// An edited event goes back to 'Pending' so the admin reviews it again.
export async function updateEvent(id, { eventType, date, time, guests, menuSelection, requirements }) {
  await pool.query(
    `UPDATE events
     SET event_type = ?, event_date = ?, event_time = ?, guests = ?,
         menu_selection = ?, requirements = ?, status = 'Pending'
     WHERE id = ?`,
    [eventType, date, time, guests, JSON.stringify(menuSelection), requirements, id]
  );
}

export async function setEventStatus(id, status) {
  await pool.query('UPDATE events SET status = ? WHERE id = ?', [status, id]);
}