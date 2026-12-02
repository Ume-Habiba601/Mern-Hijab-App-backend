// Run with: npm run seed
// Creates an admin account and sample hijabs in your MongoDB Atlas database.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');

const c = (name, hex) => ({ name, hex });

const products = [
  { name: 'Cloud Chiffon Hijab', category: 'Chiffon', fabric: 'Georgette chiffon', price: 1450, oldPrice: 1800, stock: 40, featured: true,
    description: 'A light, airy chiffon that drapes softly and holds a pin well. Finished with a clean rolled hem.',
    colors: [c('Dusty Rose', '#D8A7B1'), c('Sage', '#8FA68E'), c('Mulberry', '#6B2D5C'), c('Pearl', '#EDE6EA')] },
  { name: 'Everyday Jersey Wrap', category: 'Jersey', fabric: 'Stretch cotton jersey', price: 1250, stock: 60, featured: true,
    description: 'Stretchy and breathable, so it stays in place without pins. Easy for school, work and errands.',
    colors: [c('Charcoal', '#3C3A40'), c('Navy', '#26335C'), c('Taupe', '#A89684'), c('Plum', '#5A2A52')] },
  { name: 'Satin Silk Evening Scarf', category: 'Silk', fabric: 'Satin silk blend', price: 2950, oldPrice: 3400, stock: 18, featured: true,
    description: 'A smooth, soft-sheen scarf for weddings and dinners. Drapes in long, fluid folds.',
    colors: [c('Champagne', '#D9C29A'), c('Emerald', '#1F5B49'), c('Burgundy', '#6E1F36')] },
  { name: 'Breathable Cotton Voile', category: 'Cotton', fabric: 'Cotton voile', price: 1650, stock: 35, featured: false,
    description: 'Crisp, cool cotton voile made for warm days. Washes easily and softens with wear.',
    colors: [c('Cloud White', '#F4F1F0'), c('Sky', '#A9C3D8'), c('Mint', '#BFD8C8'), c('Lilac', '#C9B6DA')] },
  { name: 'Slip-On Instant Hijab', category: 'Instant', fabric: 'Soft jersey', price: 1350, stock: 50, featured: true,
    description: 'Slip it on and go. A sewn-in cap and a longer back panel give full coverage in seconds.',
    colors: [c('Black', '#1E1B20'), c('Stone', '#B9AFA6'), c('Deep Teal', '#235A5C')] },
  { name: 'Bamboo Under Cap', category: 'Underscarf', fabric: 'Bamboo cotton', price: 550, stock: 120, featured: false,
    description: 'A grippy, breathable under cap that keeps your hijab in place and your hair covered.',
    colors: [c('Black', '#1E1B20'), c('Nude', '#D8BFAE'), c('White', '#F4F1F0')] },
  { name: 'Ruched Chiffon Duo', category: 'Chiffon', fabric: 'Crinkle chiffon', price: 1750, stock: 22, featured: true,
    description: 'Textured crinkle chiffon with a gentle shimmer-free finish. Holds shape through the whole day.',
    colors: [c('Blush', '#E8C9D0'), c('Olive', '#7B8456'), c('Midnight', '#2D2750')] },
  { name: 'Premium Modal Hijab', category: 'Jersey', fabric: 'Modal blend', price: 1850, oldPrice: 2100, stock: 28, featured: false,
    description: 'A silky-soft modal blend with a little stretch. Resists creasing and feels light against the skin.',
    colors: [c('Oat', '#CDBBA7'), c('Berry', '#8A3B63'), c('Forest', '#2F4F3E')] },
  { name: 'Printed Silk Square', category: 'Silk', fabric: 'Silk twill', price: 3250, stock: 12, featured: false,
    description: 'A generous square in silk twill with a hand-rolled edge. Wear it as a hijab or knot it on a bag.',
    colors: [c('Garden Rose', '#C98A9B'), c('Ink Blue', '#2B3A67')] },
  { name: 'Linen-Touch Cotton Hijab', category: 'Cotton', fabric: 'Linen-cotton blend', price: 1550, stock: 0, featured: false,
    description: 'A relaxed, textured hijab with a natural linen look. Currently sold out.',
    colors: [c('Sand', '#D6C7AE'), c('Clay Rose', '#B9807A')] },
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany({});
    await Product.insertMany(products);

    const email = (process.env.ADMIN_EMAIL || 'admin@hayaa.com').toLowerCase();
    await User.deleteOne({ email });
    await User.create({ name: 'Store Admin', email, password: process.env.ADMIN_PASSWORD || 'Admin@12345', isAdmin: true });

    console.log(`Seeded ${products.length} products and admin account: ${email}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  } finally {
    await mongoose.disconnect();
  }
})();
