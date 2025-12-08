import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();


//ADMIN — LIST ALL ORDERS WITH THEIR ITEMS

router.get('/', requireAuth('admin'), async (req, res) => {
  // Fetch orders joined with users + items
  const [rows] = await pool.query(
    `SELECT 
       o.id, o.status, o.total, o.created_at,
       u.name AS buyer_name, u.email AS buyer_email,
       oi.product_id, oi.quantity, oi.unit_price
     FROM orders o
     JOIN users u ON u.id = o.buyer_id
     JOIN order_items oi ON oi.order_id = o.id
     ORDER BY o.created_at DESC`
  );

  // Manually group order items under each order
  const ordersMap = new Map();

  for (const row of rows) {
    if (!ordersMap.has(row.id)) {
      ordersMap.set(row.id, {
        id: row.id,
        status: row.status,
        total: row.total,
        created_at: row.created_at,
        buyer_name: row.buyer_name,
        buyer_email: row.buyer_email,
        items: []
      });
    }

    ordersMap.get(row.id).items.push({
      product_id: row.product_id,
      quantity: row.quantity,
      unit_price: row.unit_price
    });
  }

  res.json(Array.from(ordersMap.values()));
});

/* =========================================================
   BUYER — PLACE A NEW ORDER
   ========================================================= */
router.post('/', requireAuth('buyer'), async (req, res) => {
  const { items } = req.body; // Expected: [{ product_id, quantity }]

  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'No items' });
  }

  // Get a dedicated connection for transaction
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction(); // START TRANSACTION

    // Insert new order (total is calculated later)
    const [orderRes] = await conn.query(
      `INSERT INTO orders (buyer_id, status, total)
       VALUES (?, "pending", 0)`,
      [req.user.id]
    );

    const orderId = orderRes.insertId;
    let total = 0;

    // Process each item
    for (const it of items) {
      // Lock product row (FOR UPDATE) to ensure consistency before trigger logic runs
      const [prow] = await conn.query(
        `SELECT id, price, stock 
         FROM products 
         WHERE id = ? 
         FOR UPDATE`,
        [it.product_id]
      );

      if (!prow.length) throw new Error('Product not found');
      // Removed manual stock check: relying on trg_check_stock
      // Removed manual stock update: relying on trg_reduce_stock


      // Add item to order_items table
      await conn.query(
        `INSERT INTO order_items 
         (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, it.product_id, it.quantity, prow[0].price]
      );

      // Add to total price
      total += it.quantity * Number(prow[0].price);
    }

    // Update order with correct total amount
    await conn.query(
      `UPDATE orders 
       SET total = ?, status = "pending" 
       WHERE id = ?`,
      [total, orderId]
    );

    await conn.commit(); // COMMIT TRANSACTION

    // Return final order
    const [order] = await pool.query(
      `SELECT * FROM orders WHERE id = ?`,
      [orderId]
    );

    res.status(201).json(order[0]);

  } catch (e) {
    // If anything fails → rollback everything
    await conn.rollback();
    console.error(e);
    res.status(400).json({ error: e.message || 'Order failed' });
  } finally {
    // Always release connection back to pool
    conn.release();
  }
});

/* =========================================================
   BUYER — VIEW THEIR OWN ORDER HISTORY
   ========================================================= */
router.get('/my', requireAuth('buyer'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT 
       o.id, o.status, o.total, o.created_at,
       oi.product_id, oi.quantity, oi.unit_price,
       p.name AS product_name
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN products p ON p.id = oi.product_id
     WHERE o.buyer_id = ?
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );

  // Group items under each order
  const ordersMap = new Map();

  for (const row of rows) {
    if (!ordersMap.has(row.id)) {
      ordersMap.set(row.id, {
        id: row.id,
        status: row.status,
        total: row.total,
        created_at: row.created_at,
        items: []
      });
    }

    ordersMap.get(row.id).items.push({
      product_id: row.product_id,
      name: row.product_name,
      quantity: row.quantity,
      unit_price: row.unit_price
    });
  }

  res.json(Array.from(ordersMap.values()));
});

/* =========================================================
   ADMIN — UPDATE ORDER STATUS
   ========================================================= */
router.patch('/:id/status', requireAuth('admin'), async (req, res) => {
  const { status } = req.body;

  // Allowed status values
  const valid = ['pending', 'approved', 'delivered', 'cancelled'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  // Update status
  await pool.query(
    `UPDATE orders 
     SET status = ? 
     WHERE id = ?`,
    [status, req.params.id]
  );

  // Return updated order
  const [rows] = await pool.query(
    `SELECT * 
     FROM orders 
     WHERE id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    return res.status(404).json({ error: 'Not found' });
  }

  res.json(rows[0]);
});

export default router;
