const BarterRequest = require('../models/BarterRequest');
const Listing = require('../models/Listing');
const Trade = require('../models/Trade');
const Conversation = require('../models/Conversation');
const { AppError, asyncHandler } = require('../utils/errors');
const { createNotification } = require('../services/notificationService');

const populateRequest = (query) =>
  query
    .populate('sender', 'name avatar location ratingAverage ratingCount')
    .populate('receiver', 'name avatar location ratingAverage ratingCount')
    .populate('requestedListing', 'title images category type condition offering wantedExchange status location owner')
    .populate('offeredListing', 'title images category type condition offering wantedExchange status location owner');

// @desc    Send a new barter request
// @route   POST /api/requests
// @access  Private
const createBarterRequest = asyncHandler(async (req, res) => {
  const { requestedListingId, offeredListingId, message } = req.body;

  if (requestedListingId === offeredListingId) {
    throw new AppError('You cannot offer a listing in exchange for itself.', 400);
  }

  const [requestedListing, offeredListing] = await Promise.all([
    Listing.findById(requestedListingId),
    Listing.findById(offeredListingId),
  ]);

  if (!requestedListing || requestedListing.status === 'removed') {
    throw new AppError('The requested listing was not found.', 404);
  }
  if (!offeredListing || offeredListing.status === 'removed') {
    throw new AppError('Your offered listing was not found.', 404);
  }

  if (requestedListing.status !== 'active') {
    throw new AppError('The requested listing is no longer available for barter.', 400);
  }
  if (offeredListing.status !== 'active') {
    throw new AppError('Your offered listing must be active to send a request.', 400);
  }

  const userId = req.user._id.toString();
  if (requestedListing.owner.toString() === userId) {
    throw new AppError('You cannot send a barter request for your own listing.', 400);
  }
  if (offeredListing.owner.toString() !== userId) {
    throw new AppError('You can only offer one of your own listings.', 403);
  }

  // Prevent duplicate active requests for the same pair
  const duplicate = await BarterRequest.findOne({
    sender: req.user._id,
    requestedListing: requestedListing._id,
    offeredListing: offeredListing._id,
    status: { $in: ['pending', 'accepted'] },
  });

  if (duplicate) {
    throw new AppError('You already have an active barter request for these listings.', 409);
  }

  const barterRequest = await BarterRequest.create({
    sender: req.user._id,
    receiver: requestedListing.owner,
    requestedListing: requestedListing._id,
    offeredListing: offeredListing._id,
    message: message ? message.trim() : '',
    status: 'pending',
    statusHistory: [
      {
        status: 'pending',
        by: req.user._id,
        note: 'Barter request created',
      },
    ],
  });

  const populated = await populateRequest(BarterRequest.findById(barterRequest._id));

  await createNotification({
    io: req.app.get('io'),
    recipient: requestedListing.owner,
    actor: req.user._id,
    type: 'barter_request',
    title: 'New barter request',
    message: `${req.user.name} offered "${offeredListing.title}" for your "${requestedListing.title}".`,
    link: '/requests/incoming',
    metadata: { barterRequestId: barterRequest._id },
  });

  res.status(201).json({
    success: true,
    message: 'Barter request sent successfully.',
    request: populated,
  });
});

// @desc    Get incoming barter requests
// @route   GET /api/requests/incoming
// @access  Private
const getIncomingRequests = asyncHandler(async (req, res) => {
  const filter = { receiver: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const requests = await populateRequest(
    BarterRequest.find(filter).sort({ createdAt: -1 })
  );

  res.status(200).json({
    success: true,
    requests,
  });
});

// @desc    Get outgoing barter requests
// @route   GET /api/requests/outgoing
// @access  Private
const getOutgoingRequests = asyncHandler(async (req, res) => {
  const filter = { sender: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const requests = await populateRequest(
    BarterRequest.find(filter).sort({ createdAt: -1 })
  );

  res.status(200).json({
    success: true,
    requests,
  });
});

// @desc    Get single barter request by ID
// @route   GET /api/requests/:id
// @access  Private (sender, receiver, or admin)
const getRequestById = asyncHandler(async (req, res) => {
  const request = await populateRequest(BarterRequest.findById(req.params.id));
  if (!request) {
    throw new AppError('Barter request not found.', 404);
  }

  const userId = req.user._id.toString();
  const isParticipant =
    request.sender._id.toString() === userId ||
    request.receiver._id.toString() === userId ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You are not authorized to view this barter request.', 403);
  }

  const trade = await Trade.findOne({ barterRequest: request._id });
  const conversation = await Conversation.findOne({ barterRequest: request._id });

  res.status(200).json({
    success: true,
    request,
    tradeId: trade ? trade._id : null,
    conversationId: conversation ? conversation._id : null,
  });
});

// @desc    Update barter request status (accept, reject, cancel)
// @route   PATCH /api/requests/:id/status
// @access  Private
const updateRequestStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, note = '' } = req.body;
  const barterRequest = await BarterRequest.findById(req.params.id);

  if (!barterRequest) {
    throw new AppError('Barter request not found.', 404);
  }

  const userId = req.user._id.toString();
  const isSender = barterRequest.sender.toString() === userId;
  const isReceiver = barterRequest.receiver.toString() === userId;

  if (!isSender && !isReceiver) {
    throw new AppError('You are not authorized to update this barter request.', 403);
  }

  if (barterRequest.status !== 'pending') {
    throw new AppError(
      `Cannot change status from "${barterRequest.status}" to "${nextStatus}". Only pending requests can be updated here.`,
      400
    );
  }

  if (nextStatus === 'accepted' || nextStatus === 'rejected') {
    if (!isReceiver) {
      throw new AppError('Only the recipient of the request can accept or reject it.', 403);
    }
  } else if (nextStatus === 'cancelled') {
    if (!isSender) {
      throw new AppError('Only the sender can cancel a pending request.', 403);
    }
  } else {
    throw new AppError('Invalid target status. Use accepted, rejected, or cancelled.', 400);
  }

  let createdTrade = null;
  let conversation = null;
  const io = req.app.get('io');

  if (nextStatus === 'accepted') {
    const [requestedListing, offeredListing] = await Promise.all([
      Listing.findById(barterRequest.requestedListing),
      Listing.findById(barterRequest.offeredListing),
    ]);

    if (!requestedListing || requestedListing.status !== 'active') {
      throw new AppError('The requested listing is no longer active.', 400);
    }
    if (!offeredListing || offeredListing.status !== 'active') {
      throw new AppError('The offered listing is no longer active.', 400);
    }

    barterRequest.status = 'accepted';
    barterRequest.respondedAt = new Date();
    barterRequest.statusHistory.push({
      status: 'accepted',
      by: req.user._id,
      note: note.trim() || 'Request accepted',
    });
    await barterRequest.save();

    // Reserve both listings while the exchange is in progress
    requestedListing.status = 'reserved';
    offeredListing.status = 'reserved';
    await Promise.all([requestedListing.save(), offeredListing.save()]);

    // Auto-create Trade record
    createdTrade = await Trade.create({
      barterRequest: barterRequest._id,
      participants: [barterRequest.sender, barterRequest.receiver],
      initiator: barterRequest.sender,
      responder: barterRequest.receiver,
      initiatorListing: barterRequest.offeredListing,
      responderListing: barterRequest.requestedListing,
      agreedNotes: barterRequest.message || '',
      status: 'in_progress',
    });

    // Ensure a conversation exists and link it to the trade
    conversation = await Conversation.findOne({ barterRequest: barterRequest._id });
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [barterRequest.sender, barterRequest.receiver],
        barterRequest: barterRequest._id,
        trade: createdTrade._id,
      });
    } else {
      conversation.trade = createdTrade._id;
      await conversation.save();
    }

    // Automatically reject other competing pending requests for these exact reserved listings
    await BarterRequest.updateMany(
      {
        _id: { $ne: barterRequest._id },
        status: 'pending',
        $or: [
          { requestedListing: { $in: [requestedListing._id, offeredListing._id] } },
          { offeredListing: { $in: [requestedListing._id, offeredListing._id] } },
        ],
      },
      {
        status: 'rejected',
        respondedAt: new Date(),
        $push: {
          statusHistory: {
            status: 'rejected',
            by: req.user._id,
            note: 'One of the listings was accepted in another barter trade.',
            at: new Date(),
          },
        },
      }
    );

    await createNotification({
      io,
      recipient: barterRequest.sender,
      actor: req.user._id,
      type: 'request_accepted',
      title: 'Barter request accepted!',
      message: `${req.user.name} accepted your barter request for "${requestedListing.title}". You can now coordinate the exchange.`,
      link: `/trades/${createdTrade._id}`,
      metadata: { barterRequestId: barterRequest._id, tradeId: createdTrade._id },
    });
  } else if (nextStatus === 'rejected') {
    barterRequest.status = 'rejected';
    barterRequest.respondedAt = new Date();
    barterRequest.statusHistory.push({
      status: 'rejected',
      by: req.user._id,
      note: note.trim() || 'Request rejected',
    });
    await barterRequest.save();

    await createNotification({
      io,
      recipient: barterRequest.sender,
      actor: req.user._id,
      type: 'request_rejected',
      title: 'Barter request declined',
      message: `${req.user.name} declined your barter request.`,
      link: '/requests/outgoing',
      metadata: { barterRequestId: barterRequest._id },
    });
  } else if (nextStatus === 'cancelled') {
    barterRequest.status = 'cancelled';
    barterRequest.respondedAt = new Date();
    barterRequest.statusHistory.push({
      status: 'cancelled',
      by: req.user._id,
      note: note.trim() || 'Request cancelled by sender',
    });
    await barterRequest.save();

    await createNotification({
      io,
      recipient: barterRequest.receiver,
      actor: req.user._id,
      type: 'request_cancelled',
      title: 'Barter request cancelled',
      message: `${req.user.name} cancelled their barter request.`,
      link: '/requests/incoming',
      metadata: { barterRequestId: barterRequest._id },
    });
  }

  const populated = await populateRequest(BarterRequest.findById(barterRequest._id));

  res.status(200).json({
    success: true,
    message: `Barter request ${nextStatus}.`,
    request: populated,
    trade: createdTrade,
    conversationId: conversation ? conversation._id : null,
  });
});

module.exports = {
  createBarterRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getRequestById,
  updateRequestStatus,
};
