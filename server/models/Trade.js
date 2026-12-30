const mongoose = require('mongoose');
const { TRADE_STATUSES } = require('../utils/constants');

const tradeSchema = new mongoose.Schema(
  {
    barterRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BarterRequest',
      required: true,
      unique: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    initiator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    responder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    initiatorListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    responderListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    agreedNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Agreed notes cannot exceed 1000 characters'],
      default: '',
    },
    meetupDetails: {
      type: String,
      trim: true,
      maxlength: [500, 'Meetup details cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: TRADE_STATUSES,
      default: 'in_progress',
      index: true,
    },
    confirmations: {
      initiatorConfirmed: { type: Boolean, default: false },
      initiatorConfirmedAt: { type: Date, default: null },
      responderConfirmed: { type: Boolean, default: false },
      responderConfirmedAt: { type: Date, default: null },
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancel reason cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

tradeSchema.index({ participants: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Trade', tradeSchema);
