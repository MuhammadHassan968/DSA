/**
 * DATA STRUCTURES IMPLEMENTATION
 * ----------------------------
 * This file contains Medium-Level implementations of:
 * 1. LinkedList (Shopping Cart)
 * 2. Stack (Undo History)
 * 3. Queue (Standard Orders)
 * 4. PriorityQueue / MaxHeap (VIP Orders)
 * 5. AVLTree (Product Catalog Sorting)
 * 6. Graph (Recommendation Engine)
 *
 * Complexity is noted for key operations.
 */

// --- 1. LINKED LIST (Shopping Cart) ---
// Why: O(1) insertion/deletion at ends, easy manipulation.

class ListNode {
    constructor(data) {
        this.data = data;
        this.next = null;
    }
}

export class LinkedList {
    constructor() {
        this.head = null;
        this.size = 0;
    }

    // O(1) - Add to front
    addFirst(data) {
        const newNode = new ListNode(data);
        newNode.next = this.head;
        this.head = newNode;
        this.size++;
    }

    // O(N) - Find item by predicate
    find(predicate) {
        let current = this.head;
        while (current) {
            if (predicate(current.data)) return current.data;
            current = current.next;
        }
        return null;
    }

    // O(N) - Remove item by predicate
    remove(predicate) {
        if (!this.head) return false;

        if (predicate(this.head.data)) {
            this.head = this.head.next;
            this.size--;
            return true;
        }

        let current = this.head;
        while (current.next) {
            if (predicate(current.next.data)) {
                current.next = current.next.next;
                this.size--;
                return true;
            }
            current = current.next;
        }
        return false;
    }

    toArray() {
        const result = [];
        let current = this.head;
        while (current) {
            result.push(current.data);
            current = current.next;
        }
        return result;
    }
}

// --- 2. STACK (Undo History) ---
// Why: LIFO nature perfect for undoing last action.

export class Stack {
    constructor() {
        this.items = [];
    }

    // O(1)
    push(element) {
        this.items.push(element);
    }

    // O(1)
    pop() {
        if (this.isEmpty()) return null;
        return this.items.pop();
    }

    isEmpty() {
        return this.items.length === 0;
    }
}

// --- 3. QUEUE (Standard Orders) ---
// Why: FIFO ensures fair processing.

export class Queue {
    constructor() {
        this.items = [];
        // Note: Using array shift() is O(N), but for medium-level JS DSA it's often acceptable.
        // For strict O(1) in JS, we'd use a linked list or pointers, but array is simpler.
    }

    // O(1)
    enqueue(element) {
        this.items.push(element);
    }

    // O(N) due to shift re-indexing
    dequeue() {
        if (this.isEmpty()) return null;
        return this.items.shift();
    }

    isEmpty() {
        return this.items.length === 0;
    }
}

// --- 4. PRIORITY QUEUE (VIP Orders) ---
// Why: Max-Heap gives O(log N) insert/extract, ensuring VIP server first.

export class PriorityQueue {
    constructor() {
        this.heap = [];
    }

    // Helper to get parent index
    parent(i) { return Math.floor((i - 1) / 2); }
    left(i) { return 2 * i + 1; }
    right(i) { return 2 * i + 2; }

    // O(log N)
    enqueue(element, priority) {
        const node = { element, priority };
        this.heap.push(node);
        this.bubbleUp();
    }

    // O(log N)
    dequeue() {
        if (this.isEmpty()) return null;
        const max = this.heap[0];
        const end = this.heap.pop();
        if (this.heap.length > 0) {
            this.heap[0] = end;
            this.sinkDown();
        }
        return max.element;
    }

    bubbleUp() {
        let idx = this.heap.length - 1;
        while (idx > 0) {
            let pIdx = this.parent(idx);
            if (this.heap[pIdx].priority >= this.heap[idx].priority) break;
            [this.heap[pIdx], this.heap[idx]] = [this.heap[idx], this.heap[pIdx]];
            idx = pIdx;
        }
    }

    sinkDown() {
        let idx = 0;
        const length = this.heap.length;
        while (true) {
            let leftIdx = this.left(idx);
            let rightIdx = this.right(idx);
            let swap = null;

            if (leftIdx < length) {
                if (this.heap[leftIdx].priority > this.heap[idx].priority) {
                    swap = leftIdx;
                }
            }
            if (rightIdx < length) {
                if (
                    (swap === null && this.heap[rightIdx].priority > this.heap[idx].priority) ||
                    (swap !== null && this.heap[rightIdx].priority > this.heap[leftIdx].priority)
                ) {
                    swap = rightIdx;
                }
            }

            if (swap === null) break;
            [this.heap[idx], this.heap[swap]] = [this.heap[swap], this.heap[idx]];
            idx = swap;
        }
    }

    isEmpty() {
        return this.heap.length === 0;
    }
}

// --- 5. AVL TREE (Product Sorting) ---
// Why: Self-balancing BST ensures O(log N) search/insert even with sorted input.

class TreeNode {
    constructor(key, value) {
        this.key = key; // Price or Name
        this.values = [value]; // Handle duplicate keys by storing array of values
        this.height = 1;
        this.left = null;
        this.right = null;
    }
}

export class AVLTree {
    constructor() {
        this.root = null;
    }

    height(node) { return node ? node.height : 0; }

    // Balance factor
    getBalance(node) {
        if (!node) return 0;
        return this.height(node.left) - this.height(node.right);
    }

    rightRotate(y) {
        const x = y.left;
        const T2 = x.right;
        x.right = y;
        y.left = T2;
        y.height = Math.max(this.height(y.left), this.height(y.right)) + 1;
        x.height = Math.max(this.height(x.left), this.height(x.right)) + 1;
        return x;
    }

    leftRotate(x) {
        const y = x.right;
        const T2 = y.left;
        y.left = x;
        x.right = T2;
        x.height = Math.max(this.height(x.left), this.height(x.right)) + 1;
        y.height = Math.max(this.height(y.left), this.height(y.right)) + 1;
        return y;
    }

    insert(key, value) {
        this.root = this._insert(this.root, key, value);
    }

    _insert(node, key, value) {
        if (!node) return new TreeNode(key, value);

        if (key < node.key) {
            node.left = this._insert(node.left, key, value);
        } else if (key > node.key) {
            node.right = this._insert(node.right, key, value);
        } else {
            // Duplicate key, just add to values list
            node.values.push(value);
            return node;
        }

        node.height = 1 + Math.max(this.height(node.left), this.height(node.right));
        const balance = this.getBalance(node);

        // Left Left
        if (balance > 1 && key < node.left.key) return this.rightRotate(node);
        // Right Right
        if (balance < -1 && key > node.right.key) return this.leftRotate(node);
        // Left Right
        if (balance > 1 && key > node.left.key) {
            node.left = this.leftRotate(node.left);
            return this.rightRotate(node);
        }
        // Right Left
        if (balance < -1 && key < node.right.key) {
            node.right = this.rightRotate(node.right);
            return this.leftRotate(node);
        }

        return node;
    }

    // In-order traversal for range query [min, max]
    // O(log N + K)
    findRange(min, max) {
        const results = [];
        this._findRange(this.root, min, max, results);
        return results;
    }

    _findRange(node, min, max, results) {
        if (!node) return;

        if (node.key > min) {
            this._findRange(node.left, min, max, results);
        }

        if (node.key >= min && node.key <= max) {
            results.push(...node.values);
        }

        if (node.key < max) {
            this._findRange(node.right, min, max, results);
        }
    }

    // In-order traversal (All items sorted)
    getAllSorted() {
        const results = [];
        this._inOrder(this.root, results);
        return results;
    }

    _inOrder(node, results) {
        if (!node) return;
        this._inOrder(node.left, results);
        results.push(...node.values);
        this._inOrder(node.right, results);
    }
}

// --- 6. GRAPH (Recommendation Engine) ---
// Why: Models relationships between Users and Products.

export class Graph {
    constructor() {
        this.adjacencyList = new Map(); // Key -> Set of neighbors
    }

    addNode(node) {
        if (!this.adjacencyList.has(node)) {
            this.adjacencyList.set(node, new Set());
        }
    }

    addEdge(node1, node2) {
        this.addNode(node1);
        this.addNode(node2);
        this.adjacencyList.get(node1).add(node2);
        this.adjacencyList.get(node2).add(node1); // Undirected
    }

    // BFS to find neighbors of neighbors (Recommendations)
    // O(V + E)
    recommend(startNode, typeFilter) {
        const visited = new Set();
        const queue = [startNode];
        const recommendations = new Set();
        visited.add(startNode);

        // Depth 2 BFS
        let depth = 0;
        while (queue.length > 0 && depth < 2) {
            const levelSize = queue.length;
            for (let i = 0; i < levelSize; i++) {
                const current = queue.shift();
                const neighbors = this.adjacencyList.get(current) || new Set();

                for (const neighbor of neighbors) {
                    if (!visited.has(neighbor)) {
                        visited.add(neighbor);
                        queue.push(neighbor);

                        // If it's the type we're looking for (e.g., a Product ID string starting with 'P_')
                        // simplistic check for this demo:
                        if (typeFilter && typeFilter(neighbor)) {
                            recommendations.add(neighbor);
                        }
                    }
                }
            }
            depth++;
        }
        return Array.from(recommendations);
    }
}
