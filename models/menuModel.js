// Database queries for the menu_items table.
import { pool } from '../config/db.js';

// MySQL returns price as text and available as 0/1, so we convert them.
function formatItem(row) {
  return { ...row, price: Number(row.price), available: Boolean(row.available) };
}

// Builds the query from the filters that were sent (all are optional).
export async function getMenuItems({ category, search, dietary, maxPrice, available } = {}) {
  let sql = 'SELECT * FROM menu_items WHERE 1 = 1';
  const params = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    sql += ' AND (name LIKE ? OR CAST(ingredients AS CHAR) LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (dietary) {
    sql += ' AND JSON_CONTAINS(dietary, JSON_QUOTE(?))';
    params.push(dietary);
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    sql += ' AND price <= ?';
    params.push(Number(maxPrice));
  }
  if (available === 'true') {
    sql += ' AND available = TRUE';
  }

  sql += ' ORDER BY id';
  const [rows] = await pool.query(sql, params);
  return rows.map(formatItem);
}

export async function findMenuItemById(id) {
  const [rows] = await pool.query('SELECT * FROM menu_items WHERE id = ?', [id]);
  return rows[0] ? formatItem(rows[0]) : undefined;
}

export async function createMenuItem(item) {
  const [result] = await pool.query(
    `INSERT INTO menu_items (name, category, description, ingredients, price, dietary, available)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      item.name, item.category, item.description,
      JSON.stringify(item.ingredients), item.price,
      JSON.stringify(item.dietary), item.available,
    ]
  );
  return result.insertId;
}

export async function updateMenuItemById(id, item) {
  await pool.query(
    `UPDATE menu_items
     SET name = ?, category = ?, description = ?, ingredients = ?, price = ?, dietary = ?, available = ?
     WHERE id = ?`,
    [
      item.name, item.category, item.description,
      JSON.stringify(item.ingredients), item.price,
      JSON.stringify(item.dietary), item.available, id,
    ]
  );
}

export async function deleteMenuItemById(id) {
  const [result] = await pool.query('DELETE FROM menu_items WHERE id = ?', [id]);
  return result.affectedRows;
}