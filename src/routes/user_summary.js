
import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth('buyer'), async (req, res) => {
    try {
        const [rows] = await pool.query('CALL sp_get_user_summary(?)', [req.user.id]);
        // Stored procedures return a result set array. The first element is the actual result.
        const summary = rows[0][0];
        res.json(summary);
    } catch (error) {
        console.error('Error fetching user summary:', error);
        res.status(500).json({ error: 'Failed to fetch user summary' });
    }
});

router.get('/recommendations', requireAuth('buyer'), async (req, res) => {
    try {
        const [rows] = await pool.query('CALL sp_get_recommendations(?)', [req.user.id]);
        // Result set 0 contains the rows
        const recommendations = rows[0];
        res.json(recommendations);
    } catch (error) {
        console.error('Error fetching recommendations:', error);
        res.status(500).json({ error: 'Failed to fetch recommendations' });
    }
});

export default router;
