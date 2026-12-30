const Listing = require('../models/Listing');
const Favourite = require('../models/Favourite');
const BarterRequest = require('../models/BarterRequest');
const { AppError, asyncHandler } = require('../utils/errors');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { CATEGORIES, LISTING_CONDITIONS, LISTING_TYPES } = require('../utils/constants');
const { uploadBufferToCloudinary, deleteFromCloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

// @desc    Get listing metadata (categories, conditions, types)
// @route   GET /api/listings/meta
// @access  Public
const getListingMeta = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    categories: CATEGORIES,
    conditions: LISTING_CONDITIONS,
    types: LISTING_TYPES,
    cloudinaryConfigured: isCloudinaryConfigured(),
  });
});

// @desc    Browse, search, filter, sort, and paginate listings
// @route   GET /api/listings
// @access  Public
const getListings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12, 50);
  const {
    q,
    category,
    type,
    condition,
    location,
    owner,
    status,
    sort = 'newest',
  } = req.query;

  const filter = {};

  // Only show active listings publicly unless filtering own listings or explicitly requested by admin
  if (owner && req.user && (req.user._id.toString() === owner || req.user.role === 'admin')) {
    filter.owner = owner;
    if (status && ['active', 'reserved', 'traded', 'removed'].includes(status)) {
      filter.status = status;
    }
  } else {
    filter.status = 'active';
    if (owner) filter.owner = owner;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (type && LISTING_TYPES.includes(type)) {
    filter.type = type;
  }

  if (condition && LISTING_CONDITIONS.includes(condition)) {
    filter.condition = condition;
  }

  if (location && location.trim()) {
    const escapedLoc = location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.location = { $regex: escapedLoc, $options: 'i' };
  }

  if (q && q.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { offering: regex },
      { wantedExchange: regex },
      { category: regex },
      { location: regex },
    ];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  else if (sort === 'most_viewed') sortOption = { views: -1, createdAt: -1 };
  else if (sort === 'title_asc') sortOption = { title: 1 };

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name avatar location ratingAverage ratingCount completedTradesCount'),
    Listing.countDocuments(filter),
  ]);

  let favouriteSet = new Set();
  if (req.user && listings.length > 0) {
    const favs = await Favourite.find({
      user: req.user._id,
      listing: { $in: listings.map((l) => l._id) },
    }).select('listing');
    favouriteSet = new Set(favs.map((f) => f.listing.toString()));
  }

  const enriched = listings.map((l) => ({
    ...l.toObject(),
    isFavourited: favouriteSet.has(l._id.toString()),
  }));

  res.status(200).json({
    success: true,
    listings: enriched,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

// @desc    Get authenticated user's own listings
// @route   GET /api/listings/mine
// @access  Private
const getMyListings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { owner: req.user._id };
  if (status && ['active', 'reserved', 'traded', 'removed'].includes(status)) {
    filter.status = status;
  } else {
    filter.status = { $ne: 'removed' };
  }

  const listings = await Listing.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    listings,
  });
});

// @desc    Get single listing details
// @route   GET /api/listings/:id
// @access  Public
const getListingById = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate(
    'owner',
    'name avatar bio location ratingAverage ratingCount completedTradesCount createdAt'
  );

  if (!listing) {
    throw new AppError('Listing not found.', 404);
  }

  if (listing.status === 'removed') {
    const isOwner = req.user && req.user._id.toString() === listing.owner._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new AppError('This listing is no longer available.', 404);
    }
  }

  // Increment view count (avoid counting owner's own views)
  if (!req.user || req.user._id.toString() !== listing.owner._id.toString()) {
    await Listing.findByIdAndUpdate(listing._id, { $inc: { views: 1 } });
    listing.views += 1;
  }

  let isFavourited = false;
  if (req.user) {
    const fav = await Favourite.exists({ user: req.user._id, listing: listing._id });
    isFavourited = Boolean(fav);
  }

  // Related active listings from same category
  const related = await Listing.find({
    _id: { $ne: listing._id },
    category: listing.category,
    status: 'active',
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .populate('owner', 'name avatar location ratingAverage');

  res.status(200).json({
    success: true,
    listing: {
      ...listing.toObject(),
      isFavourited,
    },
    related,
  });
});

// @desc    Create a new listing
// @route   POST /api/listings
// @access  Private
const createListing = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    type,
    category,
    condition,
    offering,
    wantedExchange,
    wantedCategories,
    location,
  } = req.body;

  let uploadedImages = [];
  if (req.files && req.files.length > 0) {
    uploadedImages = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, 'barter-social/listings'))
    );
  }

  let parsedWantedCategories = [];
  if (Array.isArray(wantedCategories)) {
    parsedWantedCategories = wantedCategories;
  } else if (typeof wantedCategories === 'string' && wantedCategories.trim()) {
    try {
      const maybeArray = JSON.parse(wantedCategories);
      if (Array.isArray(maybeArray)) parsedWantedCategories = maybeArray;
    } catch (_) {
      parsedWantedCategories = wantedCategories.split(',').map((c) => c.trim()).filter(Boolean);
    }
  }

  const validWantedCategories = parsedWantedCategories.filter((c) => CATEGORIES.includes(c));

  const listing = await Listing.create({
    owner: req.user._id,
    title: title.trim(),
    description: description.trim(),
    type: type || 'product',
    category,
    condition: type === 'service' ? 'not_applicable' : condition || 'good',
    offering: offering.trim(),
    wantedExchange: wantedExchange.trim(),
    wantedCategories: validWantedCategories,
    location: location.trim(),
    images: uploadedImages,
  });

  const populated = await listing.populate('owner', 'name avatar location ratingAverage ratingCount');

  res.status(201).json({
    success: true,
    message: 'Listing created successfully.',
    listing: populated,
  });
});

// @desc    Update own listing
// @route   PUT /api/listings/:id
// @access  Private (owner or admin)
const updateListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new AppError('Listing not found.', 404);
  }

  const isOwner = listing.owner.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to edit this listing.', 403);
  }

  const updatableFields = [
    'title',
    'description',
    'type',
    'category',
    'condition',
    'offering',
    'wantedExchange',
    'location',
    'status',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      if (field === 'status') {
        const allowedOwnerStatuses = isAdmin
          ? ['active', 'reserved', 'traded', 'removed']
          : ['active', 'reserved'];
        if (!allowedOwnerStatuses.includes(req.body.status)) {
          throw new AppError('Invalid status change.', 400);
        }
      }
      listing[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
    }
  }

  if (listing.type === 'service') {
    listing.condition = 'not_applicable';
  }

  if (req.body.wantedCategories !== undefined) {
    let parsed = req.body.wantedCategories;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch (_) {
        parsed = parsed.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    if (Array.isArray(parsed)) {
      listing.wantedCategories = parsed.filter((c) => CATEGORIES.includes(c));
    }
  }

  // Handle removing specific existing images by publicId or url
  if (req.body.removeImages) {
    let toRemove = req.body.removeImages;
    if (typeof toRemove === 'string') {
      try {
        toRemove = JSON.parse(toRemove);
      } catch (_) {
        toRemove = [toRemove];
      }
    }
    if (Array.isArray(toRemove) && toRemove.length > 0) {
      const removeSet = new Set(toRemove);
      const removedImgs = listing.images.filter(
        (img) => removeSet.has(img.publicId) || removeSet.has(img.url)
      );
      listing.images = listing.images.filter(
        (img) => !removeSet.has(img.publicId) && !removeSet.has(img.url)
      );
      await Promise.all(removedImgs.map((img) => deleteFromCloudinary(img.publicId)));
    }
  }

  // Handle uploading additional images
  if (req.files && req.files.length > 0) {
    if (listing.images.length + req.files.length > 6) {
      throw new AppError('A listing can have at most 6 images total.', 400);
    }
    const newImgs = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, 'barter-social/listings'))
    );
    listing.images.push(...newImgs);
  }

  await listing.save();
  const populated = await listing.populate('owner', 'name avatar location ratingAverage ratingCount');

  res.status(200).json({
    success: true,
    message: 'Listing updated successfully.',
    listing: populated,
  });
});

// @desc    Delete own listing (soft-delete if referenced by requests/trades, else hard-delete)
// @route   DELETE /api/listings/:id
// @access  Private (owner or admin)
const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new AppError('Listing not found.', 404);
  }

  const isOwner = listing.owner.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to delete this listing.', 403);
  }

  const hasRequests = await BarterRequest.exists({
    $or: [{ requestedListing: listing._id }, { offeredListing: listing._id }],
  });

  if (hasRequests) {
    listing.status = 'removed';
    await listing.save();
    // Cancel any still-pending requests referencing this removed listing
    await BarterRequest.updateMany(
      {
        status: 'pending',
        $or: [{ requestedListing: listing._id }, { offeredListing: listing._id }],
      },
      { status: 'cancelled', respondedAt: new Date() }
    );
  } else {
    await Promise.all(listing.images.map((img) => deleteFromCloudinary(img.publicId)));
    await Favourite.deleteMany({ listing: listing._id });
    await listing.deleteOne();
  }

  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully.',
  });
});

module.exports = {
  getListingMeta,
  getListings,
  getMyListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
};
