const Trade = require('../models/Trade');
const BarterRequest = require('../models/BarterRequest');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Review = require('../models/Review');
const Conversation = require('../models/Conversation');
const { AppError, asyncHandler } = require('../utils/errors');
const { createNotification } = require('../services/notificationService');

const populateTrade = (query) =>
  query
    .populate('initiator', 'name avatar location ratingAverage ratingCount')
    .populate('responder', 'name avatar location ratingAverage ratingCount')
    .populate('initiatorListing', 'title images category type condition offering wantedExchange location status')
    .populate('responderListing', 'title images category type condition offering wantedExchange location status')
    .populate('barterRequest', 'message status createdAt respondedAt');

// @desc    Get all trades for authenticated user
// @route   GET /api/trades
// @access  Private
const getMyTrades = asyncHandler(async (req, res) => {
  const filter = { participants: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const trades = await populateTrade(Trade.find(filter).sort({ updatedAt: -1 }));

  // Attach whether the current user has already reviewed each trade
  const tradeIds = trades.map((t) => t._id);
  const myReviews = await Review.find({
    trade: { $in: tradeIds },
    reviewer: req.user._id,
  }).select('trade');
  const reviewedSet = new Set(myReviews.map((r) => r.trade.toString()));

  const enriched = trades.map((t) => ({
    ...t.toObject(),
    hasReviewed: reviewedSet.has(t._id.toString()),
  }));

  res.status(200).json({
    success: true,
    trades: enriched,
  });
});

// @desc    Get single trade details
// @route   GET /api/trades/:id
// @access  Private (participant or admin)
const getTradeById = asyncHandler(async (req, res) => {
  const trade = await populateTrade(Trade.findById(req.params.id));
  if (!trade) {
    throw new AppError('Trade not found.', 404);
  }

  const userId = req.user._id.toString();
  const isParticipant = trade.participants.some((p) => p.toString() === userId);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to view this trade.', 403);
  }

  const [reviews, conversation] = await Promise.all([
    Review.find({ trade: trade._id })
      .populate('reviewer', 'name avatar')
      .populate('reviewee', 'name avatar'),
    Conversation.findOne({ trade: trade._id }),
  ]);

  res.status(200).json({
    success: true,
    trade: {
      ...trade.toObject(),
      hasReviewed: reviews.some((r) => r.reviewer._id.toString() === userId),
    },
    reviews,
    conversationId: conversation ? conversation._id : null,
  });
});

// @desc    Update trade coordination/meetup notes
// @route   PATCH /api/trades/:id/details
// @access  Private (participants only)
const updateTradeDetails = asyncHandler(async (req, res) => {
  const { agreedNotes, meetupDetails } = req.body;
  const trade = await Trade.findById(req.params.id);

  if (!trade) {
    throw new AppError('Trade not found.', 404);
  }

  const userId = req.user._id.toString();
  if (!trade.participants.some((p) => p.toString() === userId)) {
    throw new AppError('You are not authorized to update this trade.', 403);
  }

  if (trade.status !== 'in_progress') {
    throw new AppError('Only in-progress trades can be updated.', 400);
  }

  if (typeof agreedNotes === 'string') trade.agreedNotes = agreedNotes.trim();
  if (typeof meetupDetails === 'string') trade.meetupDetails = meetupDetails.trim();
  await trade.save();

  const otherParticipant = trade.participants.find((p) => p.toString() !== userId);
  await createNotification({
    io: req.app.get('io'),
    recipient: otherParticipant,
    actor: req.user._id,
    type: 'trade_update',
    title: 'Trade details updated',
    message: `${req.user.name} updated the exchange coordination details.`,
    link: `/trades/${trade._id}`,
    metadata: { tradeId: trade._id },
  });

  const populated = await populateTrade(Trade.findById(trade._id));
  res.status(200).json({
    success: true,
    message: 'Trade details updated.',
    trade: populated,
  });
});

// @desc    Confirm completion of a trade (requires BOTH parties)
// @route   POST /api/trades/:id/confirm-complete
// @access  Private (participants only)
const confirmTradeCompletion = asyncHandler(async (req, res) => {
  const trade = await Trade.findById(req.params.id);
  if (!trade) {
    throw new AppError('Trade not found.', 404);
  }

  const userId = req.user._id.toString();
  const isInitiator = trade.initiator.toString() === userId;
  const isResponder = trade.responder.toString() === userId;

  if (!isInitiator && !isResponder) {
    throw new AppError('You are not authorized to confirm this trade.', 403);
  }

  if (trade.status === 'cancelled') {
    throw new AppError('A cancelled trade cannot be marked completed.', 400);
  }

  if (trade.status === 'completed') {
    const populated = await populateTrade(Trade.findById(trade._id));
    return res.status(200).json({
      success: true,
      message: 'This trade is already completed.',
      trade: populated,
    });
  }

  if (isInitiator) {
    if (!trade.confirmations.initiatorConfirmed) {
      trade.confirmations.initiatorConfirmed = true;
      trade.confirmations.initiatorConfirmedAt = new Date();
    }
  } else {
    if (!trade.confirmations.responderConfirmed) {
      trade.confirmations.responderConfirmed = true;
      trade.confirmations.responderConfirmedAt = new Date();
    }
  }

  const io = req.app.get('io');
  const otherParticipant = isInitiator ? trade.responder : trade.initiator;
  const bothConfirmed =
    trade.confirmations.initiatorConfirmed && trade.confirmations.responderConfirmed;

  if (bothConfirmed) {
    trade.status = 'completed';
    trade.completedAt = new Date();
    await trade.save();

    // Update related request, listings, and both users' completed trade counts
    await Promise.all([
      BarterRequest.findByIdAndUpdate(trade.barterRequest, {
        status: 'completed',
        $push: {
          statusHistory: {
            status: 'completed',
            by: req.user._id,
            note: 'Both parties confirmed trade completion.',
            at: new Date(),
          },
        },
      }),
      Listing.updateMany(
        { _id: { $in: [trade.initiatorListing, trade.responderListing] } },
        { status: 'traded' }
      ),
      User.updateMany(
        { _id: { $in: [trade.initiator, trade.responder] } },
        { $inc: { completedTradesCount: 1 } }
      ),
    ]);

    await Promise.all([
      createNotification({
        io,
        recipient: otherParticipant,
        actor: req.user._id,
        type: 'trade_completed',
        title: 'Trade completed!',
        message: `Both parties confirmed completion! You can now leave a review for ${req.user.name}.`,
        link: `/trades/${trade._id}`,
        metadata: { tradeId: trade._id },
      }),
      createNotification({
        io,
        recipient: req.user._id,
        actor: otherParticipant,
        type: 'trade_completed',
        title: 'Trade completed!',
        message: 'Both parties confirmed completion! You can now leave a review for your exchange partner.',
        link: `/trades/${trade._id}`,
        metadata: { tradeId: trade._id },
      }),
    ]);
  } else {
    await trade.save();

    await createNotification({
      io,
      recipient: otherParticipant,
      actor: req.user._id,
      type: 'trade_update',
      title: 'Waiting for your confirmation',
      message: `${req.user.name} confirmed that the exchange is complete. Please confirm to finalize the trade.`,
      link: `/trades/${trade._id}`,
      metadata: { tradeId: trade._id },
    });
  }

  const populated = await populateTrade(Trade.findById(trade._id));
  res.status(200).json({
    success: true,
    message: bothConfirmed
      ? 'Trade completed! Both parties have confirmed.'
      : 'Your completion confirmation has been recorded. Waiting for the other party to confirm.',
    trade: populated,
  });
});

// @desc    Cancel an in-progress trade (restores listings to active)
// @route   POST /api/trades/:id/cancel
// @access  Private (participants only)
const cancelTrade = asyncHandler(async (req, res) => {
  const { reason = '' } = req.body;
  const trade = await Trade.findById(req.params.id);

  if (!trade) {
    throw new AppError('Trade not found.', 404);
  }

  const userId = req.user._id.toString();
  if (!trade.participants.some((p) => p.toString() === userId)) {
    throw new AppError('You are not authorized to cancel this trade.', 403);
  }

  if (trade.status !== 'in_progress') {
    throw new AppError('Only in-progress trades can be cancelled.', 400);
  }

  trade.status = 'cancelled';
  trade.cancelledBy = req.user._id;
  trade.cancelReason = reason.trim();
  await trade.save();

  // Return both reserved listings to active status so users can trade again
  await Promise.all([
    Listing.updateMany(
      {
        _id: { $in: [trade.initiatorListing, trade.responderListing] },
        status: 'reserved',
      },
      { status: 'active' }
    ),
    BarterRequest.findByIdAndUpdate(trade.barterRequest, {
      status: 'cancelled',
      $push: {
        statusHistory: {
          status: 'cancelled',
          by: req.user._id,
          note: reason.trim() || 'Trade cancelled',
          at: new Date(),
        },
      },
    }),
  ]);

  const otherParticipant = trade.participants.find((p) => p.toString() !== userId);
  await createNotification({
    io: req.app.get('io'),
    recipient: otherParticipant,
    actor: req.user._id,
    type: 'trade_update',
    title: 'Trade cancelled',
    message: `${req.user.name} cancelled the trade.${reason.trim() ? ` Reason: ${reason.trim()}` : ''}`,
    link: `/trades/${trade._id}`,
    metadata: { tradeId: trade._id },
  });

  const populated = await populateTrade(Trade.findById(trade._id));
  res.status(200).json({
    success: true,
    message: 'Trade cancelled and listings restored to active.',
    trade: populated,
  });
});

module.exports = {
  getMyTrades,
  getTradeById,
  updateTradeDetails,
  confirmTradeCompletion,
  cancelTrade,
};
