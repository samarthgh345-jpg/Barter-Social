const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const env = require('./config/env');
const { isCloudinaryConfigured } = require('./config/cloudinary');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const listingRoutes = require('./routes/listingRoutes');
const barterRequestRoutes = require('./routes/barterRequestRoutes');
const tradeRoutes = require('./routes/tradeRoutes');
const chatRoutes = require('./routes/chatRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const favouriteRoutes = require('./routes/favouriteRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');

const createApp = () => {
  const app = express();

  // Trust first proxy (required on Render/Vercel for secure cookies & rate-limit IP)
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow server-to-server / curl / health checks with no Origin header
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (env.clientUrls.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Apply general rate limit to API routes
  app.use('/api', apiLimiter);

  // Health-check endpoint (for Render monitoring & deployment verification)
  app.get('/api/health', (req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbStatusMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.status(dbState === 1 ? 200 : 503).json({
      success: dbState === 1,
      service: 'barter-social-api',
      environment: env.nodeEnv,
      database: dbStatusMap[dbState] || 'unknown',
      cloudinaryConfigured: isCloudinaryConfigured(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/listings', listingRoutes);
  app.use('/api/requests', barterRequestRoutes);
  app.use('/api/trades', tradeRoutes);
  app.use('/api/conversations', chatRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/favourites', favouriteRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);

  // Fallback & centralized error handling
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
