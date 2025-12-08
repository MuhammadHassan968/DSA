import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/best-sellers', requireAuth('admin'), async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM best_sellers');
  res.json(rows);
});

export default router;
