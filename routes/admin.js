const router = require('express').Router();
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');
const wrap = require('../middleware/wrap');

router.use(protect, adminOnly);

router.get('/stats', wrap(async (req, res) => {
  const [users, products, orders, revenueAgg, recentOrders, lowStock] = await Promise.all([
    User.countDocuments({ isAdmin: false }),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'Cancelled' } } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    Order.find().populate('user', 'name').sort({ createdAt: -1 }).limit(5),
    Product.find({ stock: { $lte: 5 } }).select('name stock').sort({ stock: 1 }).limit(8),
  ]);
  res.json({ users, products, orders, revenue: revenueAgg[0]?.total || 0, recentOrders, lowStock });
}));

router.get('/users', wrap(async (req, res) => {
  res.json(await User.find().select('-password').sort({ createdAt: -1 }));
}));

module.exports = router;
