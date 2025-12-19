import { Router } from 'express';
import { store } from '../dsa/store.js';

const router = Router();

// Browse & search (AVL Tree & Map)
router.get('/', (req, res) => {
  try {
    const { minPrice, maxPrice, q } = req.query;

    let products = store.productsByPrice.getAllSorted();

    if (minPrice !== undefined && maxPrice !== undefined) {
      // DSA: AVL Tree Range Search O(log N + K)
      console.log(`DSA: AVL Tree Range Search [${minPrice}, ${maxPrice}]`);
      products = store.productsByPrice.findRange(parseFloat(minPrice), parseFloat(maxPrice));
    }

    if (q) {
      // DSA: Linear Search O(N) - Filtering in-memory list
      console.log(`DSA: Linear Search for "${q}"`);
      const term = q.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term))
      );
    }

    return res.json(products);


  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DSA Store Error' });
  }
});

// Get one (Hash Map)
router.get('/:id', (req, res) => {
  try {
    // DSA: Hash Map Search O(1)
    const product = store.productsById.get(parseInt(req.params.id));
    if (!product) return res.status(404).json({ error: 'Not found in DSA Store' });
    res.json(product);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DSA Store Error' });
  }
});

export default router;
