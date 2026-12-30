const User = require('../models/User');
const Listing = require('../models/Listing');
const BarterRequest = require('../models/BarterRequest');
const Trade = require('../models/Trade');
const Review = require('../models/Review');
const Report = require('../models/Report');
const { AppError, asyncHandler } = require('../utils/errors');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { recalculateUserRating } = require('../services/ratingService');
const { createNotification } = require('../services/notificationService');

// @desc    Get real database-backed admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    suspendedUsers,
    activeListings,
    flaggedListings,
    pendingRequests,
    inProgressTrades,
    completedTrades,
    openReports,
    totalReviews,
    recentUsers,
    recentTrades,
    recentReports,
    categoryBreakdown,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isSuspended: true }),
    Listing.countDocuments({ status: 'active' }),
    Listing.countDocuments({ isFlagged: true, status: { $ne: 'removed' } }),
    BarterRequest.countDocuments({ status: 'pending' }),
    Trade.countDocuments({ status: 'in_progress' }),
    Trade.countDocuments({ status: 'completed' }),
    Report.countDocuments({ status: 'open' }),
    Review.countDocuments(),
    User.find().sort({ createdAt: -1 }).limit(5).select('name email role isSuspended createdAt'),
    Trade.find()
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('initiator', 'name')
      .populate('responder', 'name')
      .populate('initiatorListing', 'title')
      .populate('responderListing', 'title'),
    Report.find({ status: 'open' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('reporter', 'name')
      .populate('targetListing', 'title')
      .populate('targetUser', 'name email'),
    Listing.aggregate([
      { $match: { status: { $ne: 'removed' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      suspendedUsers,
      activeListings,
      flaggedListings,
      pendingRequests,
      inProgressTrades,
      completedTrades,
      openReports,
      totalReviews,
    },
    recentUsers,
    recentTrades,
    recentReports,
    categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
  });
});

// @desc    List users for management
// @route   GET /api/admin/users
// @access  Admin
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const { q, status } = req.query;

  const filter = {};
  if (status === 'suspended') filter.isSuspended = true;
  if (status === 'active') filter.isSuspended = false;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

// @desc    Suspend or reactivate a user account
// @route   PATCH /api/admin/users/:id/status
// @access  Admin
const updateUserStatus = asyncHandler(async (req, res) => {
  const { isSuspended, suspensionReason = '' } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot suspend your own admin account.', 400);
  }
  if (user.role === 'admin' && isSuspended) {
    throw new AppError('Admin accounts cannot be suspended via this endpoint.', 400);
  }

  user.isSuspended = Boolean(isSuspended);
  user.suspensionReason = isSuspended ? suspensionReason.trim() : '';
  await user.save();

  await createNotification({
    io: req.app.get('io'),
    recipient: user._id,
    actor: req.user._id,
    type: 'account_status',
    title: isSuspended ? 'Account suspended' : 'Account reactivated',
    message: isSuspended
      ? `Your account has been suspended. ${user.suspensionReason}`
      : 'Your account has been reactivated. Welcome back!',
    link: '/dashboard',
  });

  res.status(200).json({
    success: true,
    message: isSuspended ? 'User account suspended.' : 'User account reactivated.',
    user,
  });
});

// @desc    List listings for admin moderation
// @route   GET /api/admin/listings
// @access  Admin
const getListings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const { q, status, flagged } = req.query;

  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (flagged === 'true') filter.isFlagged = true;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { category: regex }, { location: regex }];
  }

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email isSuspended'),
    Listing.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    listings,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

// @desc    Moderate a listing (approve/clear flag or remove)
// @route   PATCH /api/admin/listings/:id
// @access  Admin
const moderateListing = asyncHandler(async (req, res) => {
  const { status, isFlagged, moderationNote = '' } = req.body;
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    throw new AppError('Listing not found.', 404);
  }

  if (status && ['active', 'reserved', 'traded', 'removed'].includes(status)) {
    listing.status = status;
  }
  if (typeof isFlagged === 'boolean') {
    listing.isFlagged = isFlagged;
  }
  if (typeof moderationNote === 'string') {
    listing.moderationNote = moderationNote.trim();
  }
  await listing.save();

  if (status === 'removed') {
    await createNotification({
      io: req.app.get('io'),
      recipient: listing.owner,
      actor: req.user._id,
      type: 'listing_moderated',
      title: 'Listing removed by moderation',
      message: `Your listing "${listing.title}" was removed.${listing.moderationNote ? ` Note: ${listing.moderationNote}` : ''}`,
      link: '/dashboard/listings',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Listing moderation updated.',
    listing,
  });
});

// @desc    Monitor all trades
// @route   GET /api/admin/trades
// @access  Admin
const getTrades = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = {};
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const [trades, total] = await Promise.all([
    Trade.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('initiator', 'name email')
      .populate('responder', 'name email')
      .populate('initiatorListing', 'title category')
      .populate('responderListing', 'title category'),
    Trade.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    trades,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

// @desc    List submitted reports
// @route   GET /api/admin/reports
// @access  Admin
const getReports = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const reports = await Report.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('reporter', 'name email')
    .populate('targetListing', 'title status owner')
    .populate('targetUser', 'name email isSuspended')
    .populate('targetReview', 'rating comment isHidden reviewer reviewee')
    .populate('resolvedBy', 'name');

  res.status(200).json({
    success: true,
    reports,
  });
});

// @desc    Resolve or dismiss a report
// @route   PATCH /api/admin/reports/:id
// @access  Admin
const updateReport = asyncHandler(async (req, res) => {
  const { status, adminNote = '' } = req.body;
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new AppError('Report not found.', 404);
  }

  if (!['open', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw new AppError('Invalid report status.', 400);
  }

  report.status = status;
  report.adminNote = adminNote.trim();
  if (status === 'resolved' || status === 'dismissed') {
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
  }
  await report.save();

  res.status(200).json({
    success: true,
    message: 'Report updated.',
    report,
  });
});

// @desc    List all reviews for moderation
// @route   GET /api/admin/reviews
// @access  Admin
const getReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('reviewer', 'name email')
    .populate('reviewee', 'name email')
    .populate('trade', 'status completedAt');

  res.status(200).json({
    success: true,
    reviews,
  });
});

// @desc    Hide or unhide a review (recalculates user rating)
// @route   PATCH /api/admin/reviews/:id
// @access  Admin
const moderateReview = asyncHandler(async (req, res) => {
  const { isHidden, moderationNote = '' } = req.body;
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  review.isHidden = Boolean(isHidden);
  review.moderationNote = moderationNote.trim();
  await review.save();

  await recalculateUserRating(review.reviewee);

  res.status(200).json({
    success: true,
    message: review.isHidden ? 'Review hidden from public view.' : 'Review restored to public view.',
    review,
  });
});

module.exports = {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  getListings,
  moderateListing,
  getTrades,
  getReports,
  updateReport,
  getReviews,
  moderateReview,
};
