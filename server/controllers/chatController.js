const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const BarterRequest = require('../models/BarterRequest');
const Trade = require('../models/Trade');
const { AppError, asyncHandler } = require('../utils/errors');
const { createNotification } = require('../services/notificationService');

const populateConversation = (query) =>
  query
    .populate('participants', 'name avatar location')
    .populate({
      path: 'barterRequest',
      select: 'status requestedListing offeredListing',
      populate: [
        { path: 'requestedListing', select: 'title images' },
        { path: 'offeredListing', select: 'title images' },
      ],
    })
    .populate('trade', 'status initiatorListing responderListing');

// @desc    Get all conversations for authenticated user
// @route   GET /api/conversations
// @access  Private
const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id.toString();
  const conversations = await populateConversation(
    Conversation.find({ participants: req.user._id }).sort({ updatedAt: -1 })
  );

  const formatted = conversations.map((c) => {
    const obj = c.toObject();
    const unread = c.unreadCounts?.get(userId) || 0;
    return {
      ...obj,
      unreadCount: unread,
    };
  });

  res.status(200).json({
    success: true,
    conversations: formatted,
  });
});

// @desc    Get or create a conversation linked to a barter request or trade
// @route   POST /api/conversations
// @access  Private
const createOrGetConversation = asyncHandler(async (req, res) => {
  const { barterRequestId, tradeId } = req.body;
  const userId = req.user._id.toString();

  if (!barterRequestId && !tradeId) {
    throw new AppError('Please provide a barterRequestId or tradeId.', 400);
  }

  let participants = [];
  let linkedRequest = null;
  let linkedTrade = null;

  if (tradeId) {
    const trade = await Trade.findById(tradeId);
    if (!trade) throw new AppError('Trade not found.', 404);
    if (!trade.participants.some((p) => p.toString() === userId)) {
      throw new AppError('You are not a participant in this trade.', 403);
    }
    participants = trade.participants;
    linkedTrade = trade._id;
    linkedRequest = trade.barterRequest;
  } else {
    const request = await BarterRequest.findById(barterRequestId);
    if (!request) throw new AppError('Barter request not found.', 404);
    if (
      request.sender.toString() !== userId &&
      request.receiver.toString() !== userId
    ) {
      throw new AppError('You are not a participant in this barter request.', 403);
    }
    participants = [request.sender, request.receiver];
    linkedRequest = request._id;
  }

  let conversation = await Conversation.findOne({
    $or: [
      ...(linkedTrade ? [{ trade: linkedTrade }] : []),
      ...(linkedRequest ? [{ barterRequest: linkedRequest }] : []),
    ],
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants,
      barterRequest: linkedRequest,
      trade: linkedTrade,
    });
  }

  const populated = await populateConversation(Conversation.findById(conversation._id));

  res.status(200).json({
    success: true,
    conversation: populated,
  });
});

// @desc    Get message history for a conversation
// @route   GET /api/conversations/:id/messages
// @access  Private (participants only)
const getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  const userId = req.user._id.toString();
  if (!conversation.participants.some((p) => p.toString() === userId)) {
    throw new AppError('You are not authorized to access this conversation.', 403);
  }

  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('sender', 'name avatar');

  // Mark unread messages as read
  await Message.updateMany(
    {
      conversation: conversation._id,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    },
    { $addToSet: { readBy: req.user._id } }
  );

  conversation.unreadCounts.set(userId, 0);
  await conversation.save();

  res.status(200).json({
    success: true,
    messages,
  });
});

// @desc    Send a message in a conversation
// @route   POST /api/conversations/:id/messages
// @access  Private (participants only)
const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  const userId = req.user._id.toString();
  if (!conversation.participants.some((p) => p.toString() === userId)) {
    throw new AppError('You are not authorized to send messages in this conversation.', 403);
  }

  const recipientId = conversation.participants.find((p) => p.toString() !== userId);

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    text: text.trim(),
    readBy: [req.user._id],
  });

  conversation.lastMessage = {
    text: message.text.slice(0, 120),
    sender: req.user._id,
    createdAt: message.createdAt,
  };
  if (recipientId) {
    const currentUnread = conversation.unreadCounts.get(recipientId.toString()) || 0;
    conversation.unreadCounts.set(recipientId.toString(), currentUnread + 1);
  }
  await conversation.save();

  const populated = await message.populate('sender', 'name avatar');

  const io = req.app.get('io');
  if (io) {
    io.to(`conversation:${conversation._id.toString()}`).emit('message:new', populated);
    if (recipientId) {
      io.to(`user:${recipientId.toString()}`).emit('conversation:updated', {
        conversationId: conversation._id,
        lastMessage: conversation.lastMessage,
      });
    }
  }

  if (recipientId) {
    await createNotification({
      io,
      recipient: recipientId,
      actor: req.user._id,
      type: 'new_message',
      title: `New message from ${req.user.name}`,
      message: message.text.slice(0, 120),
      link: `/messages?conversation=${conversation._id}`,
      metadata: { conversationId: conversation._id },
    });
  }

  res.status(201).json({
    success: true,
    message: populated,
  });
});

module.exports = {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
};
