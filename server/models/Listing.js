const mongoose = require('mongoose');
const { CATEGORIES, LISTING_CONDITIONS, LISTING_TYPES } = require('../utils/constants');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
    },
    type: {
      type: String,
      enum: LISTING_TYPES,
      default: 'product',
      required: true,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },
    condition: {
      type: String,
      enum: LISTING_CONDITIONS,
      default: 'good',
    },
    offering: {
      type: String,
      required: [true, 'Please describe what you are offering'],
      trim: true,
      maxlength: [240, 'Offering summary cannot exceed 240 characters'],
    },
    wantedExchange: {
      type: String,
      required: [true, 'Please specify what you want in exchange'],
      trim: true,
      maxlength: [400, 'Wanted exchange cannot exceed 400 characters'],
    },
    wantedCategories: {
      type: [String],
      enum: CATEGORIES,
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 6,
        message: 'A listing can have at most 6 images',
      },
    },
    status: {
      type: String,
      enum: ['active', 'reserved', 'traded', 'removed'],
      default: 'active',
      index: true,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    moderationNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

listingSchema.index({
  title: 'text',
  description: 'text',
  offering: 'text',
  wantedExchange: 'text',
  location: 'text',
});
listingSchema.index({ status: 1, category: 1, createdAt: -1 });
listingSchema.index({ owner: 1, status: 1, createdAt: -1 });
listingSchema.index({ type: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Listing', listingSchema);
