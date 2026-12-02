const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');
const wrap = require('../middleware/wrap');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIELDS = ['name', 'description', 'price', 'oldPrice', 'category', 'fabric', 'colors', 'images', 'stock', 'featured'];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(404).json({ message: 'Product not found' });

// List with search, filters, sorting and pagination
router.get('/', wrap(async (req, res) => {
  const { search, category, sort = 'newest', minPrice, maxPrice, featured } = req.query;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 12, 50);

  const filter = {};
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
  }
  if (category) filter.category = category;
  if (featured === 'true') filter.featured = true;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sorts = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    rating: { rating: -1, numReviews: -1 },
  };

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .sort(sorts[sort] || sorts.newest)
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ products, total, page, pages: Math.ceil(total / limit) || 1 });
}));

router.get('/:id', validId, wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
}));

// Admin: create / update / delete
router.post('/', protect, adminOnly, wrap(async (req, res) => {
  res.status(201).json(await Product.create(pick(req.body)));
}));

router.put('/:id', protect, adminOnly, validId, wrap(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
}));

router.delete('/:id', protect, adminOnly, validId, wrap(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Product deleted' });
}));

// Customers: add a review (one per customer)
router.post('/:id/reviews', protect, validId, wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  if (product.reviews.some((r) => r.user.toString() === req.user._id.toString())) {
    return res.status(400).json({ message: 'You have already reviewed this product' });
  }
  product.reviews.push({
    user: req.user._id,
    name: req.user.name,
    rating: Number(req.body.rating),
    comment: req.body.comment || '',
  });
  product.numReviews = product.reviews.length;
  product.rating = product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length;
  await product.save();
  res.status(201).json(product);
}));

module.exports = router;
