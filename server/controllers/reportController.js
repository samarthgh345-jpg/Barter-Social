const Report = require('../models/Report');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Review = require('../models/Review');
const { AppError, asyncHandler } = require('../utils/errors');

// @desc    Submit a report against a listing, user, or review
// @route   POST /api/reports
// @access  Private
const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;

  const payload = {
    reporter: req.user._id,
    targetType,
    reason,
    details: details ? details.trim() : '',
  };

  if (targetType === 'listing') {
    const listing = await Listing.findById(targetId);
    if (!listing) throw new AppError('Listing not found.', 404);
    payload.targetListing = listing._id;
    await Listing.findByIdAndUpdate(listing._id, { isFlagged: true });
  } else if (targetType === 'user') {
    const targetUser = await User.findById(targetId);
    if (!targetUser) throw new AppError('User not found.', 404);
    if (targetUser._id.toString() === req.user._id.toString()) {
      throw new AppError('You cannot report yourself.', 400);
    }
    payload.targetUser = targetUser._id;
  } else if (targetType === 'review') {
    const review = await Review.findById(targetId);
    if (!review) throw new AppError('Review not found.', 404);
    payload.targetReview = review._id;
  } else {
    throw new AppError('Invalid report target type.', 400);
  }

  const report = await Report.create(payload);

  res.status(201).json({
    success: true,
    message: 'Report submitted. Our moderation team will review it shortly.',
    report,
  });
});

module.exports = { createReport };
