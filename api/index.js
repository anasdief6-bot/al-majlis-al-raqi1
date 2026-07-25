const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const connectDB = require('../lib/db');
const Product = require('../models/Product');
const Category = require('../models/Category');

const app = express();
app.use(cors());
app.use(express.json());

// Every DB route ensures the connection is ready first.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('DB connection error:', err.message);
    res.status(500).json({ error: 'تعذر الاتصال بقاعدة البيانات' });
  }
});

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'change-this-secret-before-production';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '1234';

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'غير مصرح' });
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'الجلسة غير صالحة، الرجاء تسجيل الدخول مجددًا' });
  }
}

/* ---------------------------- Admin auth ---------------------------- */

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password === ADMIN_PASSWORD) {
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
    return res.json({ token });
  }
  return res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
});

/* ----------------------------- Categories ---------------------------- */

app.get('/api/categories', async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, createdAt: 1 });
  res.json(categories);
});

app.post('/api/categories', requireAdmin, async (req, res) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/categories/:id', requireAdmin, async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ error: 'التصنيف غير موجود' });
    res.json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/categories/:id', requireAdmin, async (req, res) => {
  const inUse = await Product.countDocuments({ category: req.params.id });
  if (inUse > 0) {
    return res.status(400).json({ error: 'لا يمكن حذف تصنيف يحتوي على منتجات' });
  }
  await Category.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------ Products ------------------------------ */

app.get('/api/products', async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.featured) filter.featured = req.query.featured === 'true';
  const products = await Product.find(filter).populate('category').sort({ createdAt: -1 });
  res.json(products);
});

app.get('/api/products/:id', async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category');
  if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
  res.json(product);
});

app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

module.exports = app;
