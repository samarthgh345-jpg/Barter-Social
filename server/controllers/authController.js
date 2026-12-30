const User = require('../models/User');
const env = require('../config/env');
const { AppError, asyncHandler } = require('../utils/errors');
const { sendAuthResponse } = require('../utils/tokens');

// @desc    Register a new user account
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, location, bio } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // Always force role to 'user' on public registration (never allow privilege escalation)
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    role: 'user',
    location: location ? location.trim() : '',
    bio: bio ? bio.trim() : '',
  });

  return sendAuthResponse(res, user, 201, 'Account created successfully.');
});

// @desc    Log in an existing user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.isSuspended) {
    throw new AppError(
      user.suspensionReason
        ? `Your account is suspended: ${user.suspensionReason}`
        : 'Your account has been suspended. Please contact support.',
      403
    );
  }

  user.lastActiveAt = new Date();
  await user.save({ validateBeforeSave: false });

  return sendAuthResponse(res, user, 200, 'Logged in successfully.');
});

// @desc    Log out current user
// @route   POST /api/auth/logout
// @access  Public
const logout = asyncHandler(async (req, res) => {
  res.cookie(env.cookieName, '', {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    expires: new Date(0),
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// @desc    Get currently authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// @desc    Forgot password request (honest response when SMTP is not configured)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    emailSent: false,
    message:
      'Password reset emails are not yet configured on this server. If you are locked out, please contact the site administrator to reset your account securely.',
  });
});

module.exports = { register, login, logout, getMe, forgotPassword };
