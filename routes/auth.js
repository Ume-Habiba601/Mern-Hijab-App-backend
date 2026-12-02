const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const wrap = require('../middleware/wrap');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, isAdmin: u.isAdmin });

router.post('/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) {
    return res.status(400).json({ message: 'This email is already registered' });
  }
  const user = await User.create({ name, email, password }); // isAdmin is never taken from the request
  res.status(201).json({ token: sign(user._id), user: publicUser(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || !(await user.matchPassword(password || ''))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  res.json({ token: sign(user._id), user: publicUser(user) });
}));

router.get('/me', protect, (req, res) => res.json(publicUser(req.user)));

module.exports = router;
