const Review = require('../models/Review');
const Trade = require('../models/Trade');
const { AppError, asyncHandler } = require('../utils/errors');
const { recalculateUserRating } = require('../services/ratingService');
const { createNotification } = require('../services/notificationService');

// @desc    Create a review for a completed trade
// @route   POST /api/reviews
// @access  Private
const createReview = asyncHandler(async (req, res) => {
  const { tradeId, rating, comment } = req.body;

  const trade = await Trade.findById(tradeId);
  if (!trade) {
    throw new AppError('Trade not found.', 404);
  }

  if (trade.status !== 'completed') {
    throw new AppError('You can only review a trade after both parties confirm completion.', 400);
  }

  const userId = req.user._id.toString();
  const isParticipant = trade.participants.some((p) => p.toString() === userId);
  if (!isParticipant) {
    throw new AppError('You are not a participant in this trade.', 403);
  }

  const revieweeId = trade.participants.find((p) => p.toString() !== userId);

  const existing = await Review.findOne({ trade: trade._id, reviewer: req.user._id });
  if (existing) {
    throw new AppError('You have already reviewed this trade.', 409);
  }

  const review = await Review.create({
    trade: trade._id,
    reviewer: req.user._id,
    reviewee: revieweeId,
    rating: Number(rating),
    comment: comment ? comment.trim() : '',
  });

  await recalculateUserRating(revieweeId);

  await createNotification({
    io: req.app.get('io'),
    recipient: revieweeId,
    actor: req.user._id,
    type: 'review_received',
    title: 'New review received',
    message: `${req.user.name} left you a ${rating}-star review.`,
    link: `/profile/${revieweeId}`,
    metadata: { tradeId: trade._id, reviewId: review._id },
  });

  const populated = await review.populate([
    { path: 'reviewer', select: 'name avatar' },
    { path: 'reviewee', select: 'name avatar' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    review: populated,
  });
});

// @desc    Get visible reviews for a specific user
// @route   GET /api/reviews/user/:userId
// @access  Public
const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    reviewee: req.params.userId,
    isHidden: false,
  })
    .sort({ createdAt: -1 })
    .populate('reviewer', 'name avatar location')
    .populate({
      path: 'trade',
      select: 'completedAt initiatorListing responderListing',
      populate: [
        { path: 'initiatorListing', select: 'title' },
        { path: 'responderListing', select: 'title' },
      ],
    });

  res.status(200).json({
    success: true,
    reviews,
  });
});

// @desc    Get reviews given and received by authenticated user
// @route   GET /api/reviews/mine
// @access  Private
const getMyReviews = asyncHandler(async (req, res) => {
  const [received, given] = await Promise.all([
    Review.find({ reviewee: req.user._id, isHidden: false })
      .sort({ createdAt: -1 })
      .populate('reviewer', 'name avatar'),
    Review.find({ reviewer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('reviewee', 'name avatar'),
  ]);

  res.status(200).json({
    success: true,
    received,
    given,
  });
});

module.exports = { createReview, getUserReviews, getMyReviews };
