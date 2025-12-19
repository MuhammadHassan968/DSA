import { Router } from 'express';
import { store } from '../dsa/store.js';

const router = Router();

// Get Cart (Linked List -> Array)
router.get('/:userId', (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const { list } = store.getCart(userId);

        // DSA Implementation: Traversing Linked List to arrays
        const items = list.toArray();
        res.json(items);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add Item (Linked List Insertion)
router.post('/:userId/add', (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const { productId, quantity } = req.body;

        // Check Product Existence in DSA Store
        const product = store.productsById.get(parseInt(productId));
        if (!product) return res.status(404).json({ error: 'Product not found' });

        // DSA: Insert to Linked List O(1)
        store.addToCart(userId, product, quantity || 1);

        const { list } = store.getCart(userId);
        res.json({ message: 'Added to cart', cart: list.toArray() });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Undo Last Action (Stack Pop)
router.post('/:userId/undo', (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        // DSA: Stack Operation O(1)
        const result = store.undoLastCartAction(userId);

        const { list } = store.getCart(userId);
        res.json({ message: result, cart: list.toArray() });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
