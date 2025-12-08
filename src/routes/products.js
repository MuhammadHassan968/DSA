import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Browse & search
router.get('/', async (req, res) => {
  try {
    const { q, category } = req.query;
    const clauses = [];
    const params = [];
    if (q) { clauses.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
    if (category) { clauses.push('c.name = ?'); params.push(category); }

    const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       ${where} 
       ORDER BY p.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get one
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id=?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
});

// Helper to get/create category
async function getCategoryId(name) {
  if (!name) return null;
  const [rows] = await pool.query('SELECT id FROM categories WHERE name=?', [name]);
  if (rows.length) return rows[0].id;
  const [res] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
  return res.insertId;
}

// Admin create
router.post('/', requireAuth('admin'), async (req, res) => {
  const { name, description, category, price, stock, image_url } = req.body;
  if (!name || price == null || stock == null) return res.status(400).json({ error: 'Missing fields' });

  try {
    const category_id = await getCategoryId(category);
    const [result] = await pool.query(
      'INSERT INTO products (created_by, name, description, category_id, price, stock, image_url) VALUES (?,?,?,?,?,?,?)',
      [req.user.id, name, description || null, category_id, price, stock, image_url || null]
    );
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id=?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin update
router.put('/:id', requireAuth('admin'), async (req, res) => {
  const { name, description, category, price, stock, image_url } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });

    let category_id = rows[0].category_id;
    if (category !== undefined) {
      category_id = await getCategoryId(category);
    }

    await pool.query(
      'UPDATE products SET name=?, description=?, category_id=?, price=?, stock=?, image_url=? WHERE id=?',
      [name ?? rows[0].name, description ?? rows[0].description, category_id, price ?? rows[0].price, stock ?? rows[0].stock, image_url ?? rows[0].image_url, req.params.id]
    );

    const [after] = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id=?`,
      [req.params.id]
    );
    res.json(after[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin delete
router.delete('/:id', requireAuth('admin'), async (req, res) => {
  await pool.query('DELETE FROM products WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

export default router;
