import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';

const router = Router();

// ---------------------- SIGNUP ----------------------
router.post('/signup', async (req, res) => {
  const { role, email, password, name } = req.body;

  if (!['admin', 'buyer'].includes(role))
    return res.status(400).json({ error: 'Invalid role' });

  if (!email || !password || !name)
    return res.status(400).json({ error: 'Missing fields' });

  try {
    // Block admin signup
    if (role === 'admin') {
      return res.status(403).json({ error: 'Admin signup is disabled' });
    }

    // Check existing email
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email=?',
      [email]
    );
    if (existing.length > 0)
      return res.status(409).json({ error: 'Email exists' });

    // Hash password
    const hash = await bcrypt.hash(password, 10);

    // Insert user
    const [result] = await pool.query(
      'INSERT INTO users (role, email, password_hash, name) VALUES (?,?,?,?)',
      [role, email, hash, name]
    );

    const id = result.insertId;

    // Create token
    const token = jwt.sign(
      { id, role, email, name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Log login
    await pool.query('INSERT INTO logins (user_id) VALUES (?)', [id]);

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
    });

    return res.json({ id, role, email, name });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------- LOGIN ----------------------
router.post('/login', async (req, res) => {
  const { role, email, password } = req.body;

  if (!['admin', 'buyer'].includes(role))
    return res.status(400).json({ error: 'Invalid role' });

  try {
    // Fetch user
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email=? AND role=?',
      [email, role]
    );

    if (!rows.length)
      return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];

    // Check password
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok)
      return res.status(401).json({ error: 'Invalid credentials' });

    // Create token
    const token = jwt.sign(
      {
        id: user.id,
        role,
        email: user.email,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Log login
    await pool.query('INSERT INTO logins (user_id) VALUES (?)', [user.id]);

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
    });

    return res.json({
      id: user.id,
      role,
      email: user.email,
      name: user.name,
    });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------- LOGOUT ----------------------
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

// ---------------------- GET CURRENT USER ----------------------
router.get('/me', async (req, res) => {
  const token = req.cookies.token;

  if (!token)
    return res.json({ user: null });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ user: decoded });
  } catch (e) {
    res.json({ user: null });
  }
});

export default router;
