const User = require('../models/User');
const Listing = require('../models/Listing');
const BarterRequest = require('../models/BarterRequest');
const Trade = require('../models/Trade');
const Favourite = require('../models/Favourite');
const Notification = require('../models/Notification');
const { AppError, asyncHandler } = require('../utils/errors');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

// @desc    Get public profile and active listings for a user
// @route   GET /api/users/:id
// @access  Public
const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const listings = await Listing.find({ owner: user._id, status: 'active' })
    .sort({ createdAt: -1 })
    .limit(24);

  res.status(200).json({
    success: true,
    user: user.toPublicJSON(),
    listings,
  });
});

// @desc    Update authenticated user's profile
// @route   PUT /api/users/me
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, location, phone, skills } = req.body;
  const user = await User.findById(req.user._id);

  if (typeof name === 'string') user.name = name.trim();
  if (typeof bio === 'string') user.bio = bio.trim();
  if (typeof location === 'string') user.location = location.trim();
  if (typeof phone === 'string') user.phone = phone.trim();
  if (Array.isArray(skills)) {
    user.skills = skills
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 15);
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

// @desc    Upload or replace profile avatar
// @route   POST /api/users/me/avatar
// @access  Private
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400);
  }

  const user = await User.findById(req.user._id);
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'barter-social/avatars');

  if (user.avatar?.publicId) {
    await deleteFromCloudinary(user.avatar.publicId);
  }

  user.avatar = uploaded;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile photo updated.',
    user,
  });
});

// @desc    Get dashboard overview metrics for the authenticated user
// @route   GET /api/users/me/dashboard
// @access  Private
const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    activeListings,
    incomingPending,
    outgoingPending,
    activeTrades,
    completedTrades,
    favouritesCount,
    unreadNotifications,
    recentRequests,
    recentTrades,
  ] = await Promise.all([
    Listing.countDocuments({ owner: userId, status: 'active' }),
    BarterRequest.countDocuments({ receiver: userId, status: 'pending' }),
    BarterRequest.countDocuments({ sender: userId, status: 'pending' }),
    Trade.countDocuments({ participants: userId, status: 'in_progress' }),
    Trade.countDocuments({ participants: userId, status: 'completed' }),
    Favourite.countDocuments({ user: userId }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    BarterRequest.find({ $or: [{ sender: userId }, { receiver: userId }] })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('sender', 'name avatar')
      .populate('receiver', 'name avatar')
      .populate('requestedListing', 'title images category type')
      .populate('offeredListing', 'title images category type'),
    Trade.find({ participants: userId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('initiator', 'name avatar')
      .populate('responder', 'name avatar')
      .populate('initiatorListing', 'title images')
      .populate('responderListing', 'title images'),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      activeListings,
      incomingPending,
      outgoingPending,
      activeTrades,
      completedTrades,
      favouritesCount,
      unreadNotifications,
      ratingAverage: req.user.ratingAverage,
      ratingCount: req.user.ratingCount,
    },
    recentRequests,
    recentTrades,
  });
});

module.exports = { getPublicProfile, updateProfile, uploadAvatar, getDashboardStats };
