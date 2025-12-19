import pool from '../db.js';
import { LinkedList, Stack, Queue, PriorityQueue, AVLTree, Graph } from './structures.js';

class MemoryStore {
    constructor() {
        // 1. Catalogs
        this.productsById = new Map(); // O(1) Access
        this.productsByPrice = new AVLTree(); // O(log N) Search/Sort

        // 2. User Data
        this.carts = new Map(); // UserId -> LinkedList
        this.cartHistory = new Map(); // UserId -> Stack (Undo)

        // 3. Orders
        this.orderQueue = new Queue(); // FIFO
        this.vipQueue = new PriorityQueue(); // Max-Heap

        // 4. Recommendation Engine
        this.graph = new Graph();
    }

    async init() {
        console.log('DSA: Initializing In-Memory Store...');
        try {
            await this.loadProducts();
            await this.buildGraph();
            console.log('DSA: Store Initialized.');
        } catch (err) {
            console.error('DSA: Init failed', err);
        }
    }

    // Load Products into Hash Map and AVL Tree
    async loadProducts() {
        const [rows] = await pool.query('SELECT * FROM products');
        for (const p of rows) {
            // Hash Map Entry
            this.productsById.set(p.id, p);

            // AVL Tree Insert (Price-based)
            // Storing full product object in tree for retrieval
            this.productsByPrice.insert(parseFloat(p.price), p);

            // Add to Graph nodes
            this.graph.addNode(`P_${p.id}`);
        }
        console.log(`DSA: Loaded ${rows.length} products into AVL Tree & Map.`);
    }

    // Build Graph from Order History (Users purchased Products)
    async buildGraph() {
        // Fetch all orders/order_items to build User-Product relationships
        const [rows] = await pool.query(`
            SELECT o.buyer_id, oi.product_id 
            FROM orders o 
            JOIN order_items oi ON o.id = oi.order_id
        `);

        for (const r of rows) {
            const uNode = `U_${r.buyer_id}`;
            const pNode = `P_${r.product_id}`;
            this.graph.addEdge(uNode, pNode);
        }
        console.log(`DSA: Built Graph from ${rows.length} purchase records.`);
    }

    // --- CART OPERATIONS (Linked List + Stack) ---

    getCart(userId) {
        if (!this.carts.has(userId)) {
            this.carts.set(userId, new LinkedList());
            this.cartHistory.set(userId, new Stack());
        }
        return {
            list: this.carts.get(userId),
            history: this.cartHistory.get(userId)
        };
    }

    addToCart(userId, product, quantity) {
        const { list, history } = this.getCart(userId);

        // Check if item exists (O(N) for Linked List)
        const existing = list.find(item => item.productId === product.id);
        if (existing) {
            existing.quantity += quantity;
            // Record Action for Undo
            history.push({ type: 'UPDATE', productId: product.id, oldQty: existing.quantity - quantity });
        } else {
            const newItem = {
                productId: product.id,
                name: product.name,
                price: parseFloat(product.price),
                quantity: quantity
            };
            list.addFirst(newItem);
            // Record Action for Undo
            history.push({ type: 'ADD', productId: product.id });
        }
    }

    undoLastCartAction(userId) {
        const { list, history } = this.getCart(userId);
        const action = history.pop();
        if (!action) return 'Nothing to undo';

        if (action.type === 'ADD') {
            // Reverse of Add is Remove
            list.remove(item => item.productId === action.productId);
            return `Undid ADD of product ${action.productId}`;
        } else if (action.type === 'UPDATE') {
            // Reverse of Update is Update back to old Value
            const existing = list.find(item => item.productId === action.productId);
            if (existing) existing.quantity = action.oldQty;
            return `Undid UPDATE of product ${action.productId}`;
        }
    }

    // --- ORDER OPERATIONS (Queue + Heap) ---

    // Place order into appropriate queue
    queueOrder(order) {
        // Simplified Logic: Orders > $1000 are VIP
        if (order.total > 1000) {
            // Priority = Total Amount
            this.vipQueue.enqueue(order, order.total);
            console.log(`DSA: VIP Order Queued (Heap): $${order.total}`);
        } else {
            this.orderQueue.enqueue(order);
            console.log(`DSA: Standard Order Queued (FIFO): $${order.total}`);
        }
    }

    processNextOrder() {
        // Always check VIP Queue first (Max Heap)
        if (!this.vipQueue.isEmpty()) {
            const order = this.vipQueue.dequeue();
            return { order, type: 'VIP', reason: 'High Value (Heap)' };
        }

        // Then Check Standard Queue (FIFO)
        if (!this.orderQueue.isEmpty()) {
            const order = this.orderQueue.dequeue();
            return { order, type: 'Standard', reason: 'FIFO' };
        }

        return null; // No orders
    }
}

// Singleton Instance
export const store = new MemoryStore();
