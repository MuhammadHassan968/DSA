import { Router } from 'express';
import pool from '../db.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });

    const [products] = await pool.query(
      'SELECT p.name, p.description, c.name as category, p.price, p.stock ' +
      'FROM products p ' +
      'LEFT JOIN categories c ON p.category_id = c.id ' +
      'LIMIT 100'
    );

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'models/gemini-2.5-flash' });

    const prompt = `You are SmartCart Assistant. Use the following product catalog to answer user questions succinctly. If asked for recommendations, consider best value and availability.\nProducts JSON: ${JSON.stringify(products)}\nUser: ${message}`;

    const result = await model.generateContent(prompt);
    let text = result.response.text();

    // Parse markdown to HTML
    // Bold: **text** or __text__ -> <strong>text</strong>
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');

    // Italic: *text* or _text_ -> <em>text</em>
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    text = text.replace(/_(.+?)_/g, '<em>$1</em>');

    // Line breaks: \n -> <br>
    text = text.replace(/\n/g, '<br>');

    res.json({ reply: text });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Chat error' });
  }
});

export default router;
