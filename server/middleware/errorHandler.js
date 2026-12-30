const env = require('../config/env');

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    const field = keys.length ? keys.join(', ') : 'value';
    message = `A record with this ${field} already exists.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed.';
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image file size exceeds the 5 MB limit.';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'You can upload at most 6 images per listing.';
    } else {
      message = err.message;
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  const payload = {
    success: false,
    message: statusCode >= 500 && env.isProd ? 'Something went wrong. Please try again later.' : message,
  };

  if (errors) payload.errors = errors;
  if (!env.isProd && !env.isTest && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFound, errorHandler };
