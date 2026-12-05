// Database queries for the users table.
import { pool } from '../config/db.js';

export async function findUserByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
}

// Safe version: never returns password_hash.
export async function findUserById(id) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, phone, dietary, created_at FROM users WHERE id = ?',
    [id]
  );
  return rows[0];
}

export async function createUser({
  name, email, passwordHash, role = 'customer', phone = null, dietary = '',
}) {
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, phone, dietary) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, passwordHash, role, phone, dietary]
  );
  return result.insertId;
}

export async function getAllUsers() {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, phone, dietary, created_at FROM users ORDER BY id'
  );
  return rows;
}

export async function updateUserById(id, { name, phone, dietary, role }) {
  await pool.query(
    'UPDATE users SET name = ?, phone = ?, dietary = ?, role = ? WHERE id = ?',
    [name, phone, dietary, role, id]
  );
}

// Returns how many rows were deleted (0 = user not found).
export async function deleteUserById(id) {
  const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
  return result.affectedRows;
}