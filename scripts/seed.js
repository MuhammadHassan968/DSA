import dotenv from 'dotenv';
dotenv.config();
import bcrypt from 'bcryptjs';
import pool from '../src/db.js';

async function run() {
  const adminEmail = 'admin@smartcart.com';
  const adminPass = 'Admin@12345';
  const adminName = 'Smart Admin';

  try {
    console.log('Seeding database...');
    // ensure DB exists
    await pool.query('SELECT 1');

    // upsert admin
    const [a] = await pool.query('SELECT id FROM users WHERE email=?', [adminEmail]);
    let adminId;
    if (a.length) {
      adminId = a[0].id;
      console.log('Admin exists:', adminEmail);
    } else {
      const hash = await bcrypt.hash(adminPass, 10);
      const [ins] = await pool.query('INSERT INTO users (role, email, password_hash, name) VALUES (?,?,?,?)', ['admin', adminEmail, hash, adminName]);
      adminId = ins.insertId;
      await pool.query('INSERT INTO logins (user_id) VALUES (?)', [adminId]);
      console.log('Admin created:', adminEmail);
    }

    // sample products
    const products = [
      // Electronics
      { name: 'Bang & Olufsen Beoplay H95', category: 'Electronics', price: 899.00, stock: 15, image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1000&auto=format&fit=crop', description: 'Ultimate over-ear headphones with adaptive active noise cancellation.' },
      { name: 'Leica Q2 Digital Camera', category: 'Electronics', price: 5795.00, stock: 8, image_url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=1000&auto=format&fit=crop', description: 'Full-frame compact camera with Summilux 28mm f/1.7 ASPH lens.' },
      { name: 'Apple MacBook Pro 16"', category: 'Electronics', price: 2499.00, stock: 10, image_url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca4?q=80&w=1000&auto=format&fit=crop', description: 'The most powerful MacBook Pro ever is here.' },
      { name: 'Sony A7 IV Mirrorless Camera', category: 'Electronics', price: 2498.00, stock: 5, image_url: 'https://images.unsplash.com/photo-1516724562728-afc824a36e84?q=80&w=1000&auto=format&fit=crop', description: 'The latest in full-frame mirrorless technology.' },
      { name: 'Marshall Stanmore II', category: 'Electronics', price: 349.00, stock: 20, image_url: 'https://images.unsplash.com/photo-1621259182978-fbf93132d53d?q=80&w=1000&auto=format&fit=crop', description: 'Classic Marshall details such as a textured vinyl covering.' },

      // Accessories
      { name: 'Rolex Submariner Date', category: 'Accessories', price: 14500.00, stock: 3, image_url: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?q=80&w=1000&auto=format&fit=crop', description: 'Oystersteel luxury watch with ceramic bezel.' },
      { name: 'Gucci Dionysus Shoulder Bag', category: 'Accessories', price: 2980.00, stock: 10, image_url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=1000&auto=format&fit=crop', description: 'Structured leather bag with textured tiger head closure.' },
      { name: 'Ray-Ban Aviator Classic', category: 'Accessories', price: 163.00, stock: 50, image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=1000&auto=format&fit=crop', description: 'Currently one of the most iconic sunglass models in the world.' },
      { name: 'Hermès Silk Scarf', category: 'Accessories', price: 495.00, stock: 12, image_url: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?q=80&w=1000&auto=format&fit=crop', description: 'Hand-rolled silk scarf with vibrant prints.' },
      { name: 'Louis Vuitton Keepall', category: 'Accessories', price: 2550.00, stock: 4, image_url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=1000&auto=format&fit=crop', description: 'An icon since the appearance in 1930, the Keepall embodies the spirit of modern travel.' },

      // Apparel
      { name: 'Burberry Trench Coat', category: 'Apparel', price: 2490.00, stock: 7, image_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=1000&auto=format&fit=crop', description: 'The classic Kensington heritage trench coat.' },
      { name: 'Ralph Lauren Cashmere Sweater', category: 'Apparel', price: 398.00, stock: 25, image_url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=1000&auto=format&fit=crop', description: 'Luxuriously soft cable-knit cashmere sweater.' },
      { name: 'Saint Laurent Leather Jacket', category: 'Apparel', price: 4990.00, stock: 2, image_url: 'https://images.unsplash.com/photo-1551028919-30164775ad68?q=80&w=1000&auto=format&fit=crop', description: 'Classic motorcycle jacket in lambskin.' },
      { name: 'Gucci Silk Dress', category: 'Apparel', price: 3200.00, stock: 5, image_url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=1000&auto=format&fit=crop', description: 'Flowing silk dress with floral print.' },
      { name: 'Balenciaga Hoodie', category: 'Apparel', price: 895.00, stock: 30, image_url: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=1000&auto=format&fit=crop', description: 'Oversized cotton hoodie with logo print.' }
    ];

    // Helper to get/create category
    async function getCategoryId(name) {
      const [rows] = await pool.query('SELECT id FROM categories WHERE name=?', [name]);
      if (rows.length) return rows[0].id;
      const [res] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
      return res.insertId;
    }

    for (const p of products) {
      const [exists] = await pool.query('SELECT id FROM products WHERE name=?', [p.name]);
      if (!exists.length) {
        const categoryId = await getCategoryId(p.category);
        await pool.query(
          'INSERT INTO products (created_by, name, description, category_id, price, stock, image_url) VALUES (?,?,?,?,?,?,?)',
          [adminId, p.name, p.description, categoryId, p.price, p.stock, p.image_url]
        );
        console.log('Inserted product:', p.name);
      }
    }

    console.log('Seeding complete. Admin credentials:');
    console.log('Email:', adminEmail);
    console.log('Password:', adminPass);
  } catch (e) {
    console.error('Seed failed', e);
  } finally {
    pool.end();
  }
}

run();
