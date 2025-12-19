import { Router } from 'express';
import { store } from '../dsa/store.js';

const router = Router();

// Get Recommendations (Graph BFS)
router.get('/:userId', (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const userNode = `U_${userId}`;

        // DSA Logic: Graph BFS
        console.log(`DSA: Generating recommendations for ${userNode}...`);
        const recommendedNodes = store.graph.recommend(userNode, (node) => node.startsWith('P_'));

        // Convert Node IDs (P_123) back to Product IDs (123)
        const products = [];
        for (const node of recommendedNodes) {
            const id = parseInt(node.split('_')[1]);
            const product = store.productsById.get(id);
            if (product) products.push(product);
        }

        // Fallback if no history or graph connections: Return top items from AVL Tree
        if (products.length === 0) {
            console.log('DSA: No graph recommendations found, falling back to AVL sorted list.');
            const all = store.productsByPrice.getAllSorted();
            // Return top 3 expensive items as "Premium" recommendations
            return res.json(all.slice(all.length - 3).reverse());
        }

        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
