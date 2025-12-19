import { Router } from 'express';
import { store } from '../dsa/store.js';

const router = Router();

// Place Order (Enqueues into FIFO or Priority Queue)
router.post('/', async (req, res) => {
  const { userId, total, items } = req.body;
  if (!userId || !total) return res.status(400).json({ error: 'Missing userId or total' });

  // 1. Create Order Object
  const order = {
    id: Date.now(), // Mock ID
    userId,
    total: parseFloat(total),
    items: items || [],
    status: 'pending',
    timestamp: new Date()
  };

  // 2. DSA: Queue or PriorityQueue Insertion
  // Logic inside store.queueOrder determines if it goes to VIP Heap or Normal Queue
  store.queueOrder(order);

  res.status(201).json({
    message: 'Order Queued Successfully',
    orderId: order.id,
    note: order.total > 1000 ? 'VIP Service Detected (Priority Queue)' : 'Standard Service (FIFO Queue)'
  });
});

// Admin: Process Next Order (Dequeues from Heap/Queue)
router.post('/process', (req, res) => {
  // DSA: Poll from Heaps/Queues
  const result = store.processNextOrder();

  if (!result) {
    return res.status(200).json({ message: 'No orders to process' });
  }

  res.json({
    message: 'Order Processed',
    dsa_logic: result.reason, // e.g., "High Value (Heap)"
    order: result.order
  });
});

export default router;
