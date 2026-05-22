const express = require('express');
const cors = require('cors');
const path = require('path');


require('dotenv').config();

const pool = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const productRoutes = require('./routes/product.routes');
const categoryRoutes = require('./routes/category.routes');
const orderRoutes = require('./routes/order.routes');
const sellerRoutes = require('./routes/seller.routes');
const adminRoutes = require('./routes/admin.routes');
const couponRoutes = require('./routes/coupon.routes');
const homeRoutes = require('./routes/home.routes');
const collectionRoutes = require('./routes/collection.routes');
const brandRoutes = require('./routes/brand.routes');
const addressRoutes = require('./routes/address.routes');
const referralRoutes = require('./routes/referral.routes');
const vfrRoutes = require('./routes/vfr.routes');
const fitRoutes = require('./routes/fit.routes');

const app = express();

app.use(cors({
  origin: function (origin, callback) {

    if (!origin) return callback(null, true);

    const allowedPatterns = [
      /^http:\/\/localhost:\d+$/,
      /^http:\/\/127\.0\.0\.1:\d+$/
    ];

    const isAllowed = allowedPatterns.some((pattern) => pattern.test(origin));

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }

  },
  credentials: true
}));

app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, '../uploads')));
app.use(express.urlencoded({ extended: true }));

app.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({
      success: true,
      message: 'Drippy API is running',
      db: rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message,
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/vfr', vfrRoutes);
app.use('/api/fit', fitRoutes);
module.exports = app;
