const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signToken = (user) => {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
};

const verifyToken = (token) => {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.verify(token, env.jwtSecret);
};

const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
});

const sendAuthResponse = (res, user, statusCode = 200, message = 'Success') => {
  const token = signToken(user);
  res.cookie(env.cookieName, token, getCookieOptions());

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    bio: user.bio,
    location: user.location,
    phone: user.phone,
    skills: user.skills,
    ratingAverage: user.ratingAverage,
    ratingCount: user.ratingCount,
    completedTradesCount: user.completedTradesCount,
    isSuspended: user.isSuspended,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return res.status(statusCode).json({
    success: true,
    message,
    token,
    user: safeUser,
  });
};

module.exports = {
  signToken,
  verifyToken,
  getCookieOptions,
  sendAuthResponse,
};
