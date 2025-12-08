import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth('buyer'), async (req, res) => {
  const { product_id, rating, comment } = req.body;
  if (!product_id || !rating) return res.status(400).json({ error: 'Missing fields' });

  // Check if buyer has purchased this product and order is delivered
  const [orders] = await pool.query(
    'SELECT o.id FROM orders o ' +
    'JOIN order_items oi ON oi.order_id = o.id ' +
    'WHERE o.buyer_id = ? AND oi.product_id = ? AND o.status = "delivered"',
    [req.user.id, product_id]
  );

  if (orders.length === 0) {
    return res.status(403).json({ error: 'You can only review products from delivered orders.' });
  }

  // Check if review already exists
  const [existing] = await pool.query(
    'SELECT id FROM reviews WHERE user_id = ? AND product_id = ?',
    [req.user.id, product_id]
  );

  if (existing.length > 0) {
    return res.status(400).json({ error: 'You have already reviewed this product.' });
  }

  await pool.query('INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?,?,?,?)', [req.user.id, product_id, rating, comment || null]);
  res.status(201).json({ ok: true });
});

router.get('/product/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT r.*, u.name as buyer_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=? ORDER BY r.created_at DESC', [req.params.id]);
  res.json(rows);
});

export default router;
