const router = require('express').Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');
const wrap = require('../middleware/wrap');

const FREE_SHIPPING_OVER = Number(process.env.FREE_SHIPPING_OVER || 5000);
const SHIPPING_FEE = Number(process.env.SHIPPING_FEE || 250);

// Place an order. Prices come from the database, never from the browser.
router.post('/', protect, wrap(async (req, res) => {
  const { items, shippingAddress, note } = req.body;
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'Your cart is empty' });
  const missing = ['fullName', 'phone', 'address', 'city'].some((k) => !shippingAddress || !shippingAddress[k]);
  if (missing) return res.status(400).json({ message: 'Please fill in all delivery details' });

  const orderItems = [];
  for (const it of items) {
    const product = mongoose.isValidObjectId(it.product) ? await Product.findById(it.product) : null;
    const qty = Math.max(parseInt(it.qty, 10) || 1, 1);
    if (!product) return res.status(400).json({ message: 'A product in your cart is no longer available' });
    if (product.stock < qty) {
      return res.status(400).json({ message: `${product.name} has only ${product.stock} left in stock` });
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      qty,
      color: it.color || '',
      image: product.images[0] || '',
    });
  }

  const itemsPrice = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shippingPrice = itemsPrice >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;

  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    shippingAddress,
    note: note || '',
    itemsPrice,
    shippingPrice,
    totalPrice: itemsPrice + shippingPrice,
  });

  for (const i of orderItems) await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.qty } });
  res.status(201).json(order);
}));

// My orders
router.get('/mine', protect, wrap(async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
}));

// Admin: all orders
router.get('/', protect, adminOnly, wrap(async (req, res) => {
  res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 }));
}));

// One order (owner or admin)
router.get('/:id', protect, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Order not found' });
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.user._id.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    return res.status(403).json({ message: 'This is not your order' });
  }
  res.json(order);
}));

// Admin: change status (cancelling puts items back in stock)
router.put('/:id/status', protect, adminOnly, wrap(async (req, res) => {
  const { status } = req.body;
  if (!Order.schema.path('status').enumValues.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (status === 'Cancelled' && order.status !== 'Cancelled') {
    for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  }
  if (order.status === 'Cancelled' && status !== 'Cancelled') {
    for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.qty } });
  }
  order.status = status;
  await order.save();
  res.json(order);
}));

module.exports = router;
