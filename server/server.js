const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const helmet = require('helmet');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
connectDB();

const app = express();

// Needed on hosts that sit behind a proxy (Render, Railway, etc.)
app.set('trust proxy', 1);

app.use(cors());
app.use(express.json());
app.use(helmet());

// Public uploads (profile photos, completion photos).
// Helmet blocks cross-origin images by default, so allow them for this folder only.
app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static('uploads'));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts, please try again later' }
});
app.use('/api/auth', authLimiter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    message: 'PrimeServices server is running'
  });
});

// When the database is not connected, say so instead of letting every query
// fail with a generic error. Health checks still answer.
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({
    message: 'The database is not reachable. Add this computer\'s public IP in MongoDB Atlas > Network Access, wait a few seconds, then try again.'
  });
});

const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

const providerRoutes = require('./routes/providerRoutes');
app.use('/api/providers', providerRoutes);

const categoryRoutes = require('./routes/categoryRoutes');
app.use('/api/categories', categoryRoutes);

const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

const requestRoutes = require('./routes/requestRoutes');
app.use('/api/requests', requestRoutes);

const reviewRoutes = require('./routes/reviewRoutes');
app.use('/api/reviews', reviewRoutes);

const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/notifications', notificationRoutes);

const reportRoutes = require('./routes/reportRoutes');
app.use('/api/reports', reportRoutes);

const favoriteRoutes = require('./routes/favoriteRoutes');
app.use('/api/favorites', favoriteRoutes);

const contactRoutes = require('./routes/contactRoutes');
app.use('/api/contact', contactRoutes);

// In production the server also serves the built React app (client/dist)
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '../client/dist');
  app.use(express.static(clientDist));

  // Any non-API, non-upload URL returns the React app so refreshes and deep links work
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.name === 'MulterError' ? 400 : (err.status || 500);
  const message = err.code === 'LIMIT_FILE_SIZE'
    ? 'File is too large (maximum 10 MB)'
    : (err.message || 'Server error');
  res.status(status).json({ message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});