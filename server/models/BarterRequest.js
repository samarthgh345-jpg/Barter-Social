const mongoose = require('mongoose');
const { BARTER_REQUEST_STATUSES } = require('../utils/constants');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: BARTER_REQUEST_STATUSES,
      required: true,
    },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const barterRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    offeredListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: BARTER_REQUEST_STATUSES,
      default: 'pending',
      index: true,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

barterRequestSchema.index({ sender: 1, status: 1, createdAt: -1 });
barterRequestSchema.index({ receiver: 1, status: 1, createdAt: -1 });
barterRequestSchema.index({ sender: 1, requestedListing: 1, offeredListing: 1, status: 1 });

module.exports = mongoose.model('BarterRequest', barterRequestSchema);
