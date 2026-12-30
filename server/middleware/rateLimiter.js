const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const noopLimiter = (req, res, next) => next();

const apiLimiter = env.isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Too many requests from this IP. Please try again in a few minutes.',
      },
    });

const authLimiter = env.isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Too many authentication attempts. Please try again after 15 minutes.',
      },
    });

const messageLimiter = env.isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 60 * 1000,
      max: 60,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Sending messages too quickly. Please slow down.',
      },
    });

module.exports = { apiLimiter, authLimiter, messageLimiter };
