// Run once: node scripts/createAdmin.js
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

const email = 'admin@restaurant.com';
const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);

if (rows.length > 0) {
  console.log('Admin already exists');
} else {
  const hash = await bcrypt.hash('admin123', 10);
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', ?, ?, 'admin')",
    [email, hash]
  );
  console.log('Admin created: admin@restaurant.com / admin123');
}
await pool.end();