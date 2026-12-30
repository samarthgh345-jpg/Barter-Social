const Favourite = require('../models/Favourite');
const Listing = require('../models/Listing');
const { AppError, asyncHandler } = require('../utils/errors');

// @desc    Get current user's favourite listings
// @route   GET /api/favourites
// @access  Private
const getFavourites = asyncHandler(async (req, res) => {
  const favourites = await Favourite.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'listing',
      populate: {
        path: 'owner',
        select: 'name avatar location ratingAverage ratingCount',
      },
    });

  // Filter out listings that were hard-deleted or removed
  const activeFavs = favourites.filter((f) => f.listing && f.listing.status !== 'removed');

  res.status(200).json({
    success: true,
    favourites: activeFavs.map((f) => ({
      _id: f._id,
      createdAt: f.createdAt,
      listing: {
        ...f.listing.toObject(),
        isFavourited: true,
      },
    })),
  });
});

// @desc    Toggle favourite status for a listing
// @route   POST /api/favourites/:listingId
// @access  Private
const toggleFavourite = asyncHandler(async (req, res) => {
  const { listingId } = req.params;
  const listing = await Listing.findById(listingId);
  if (!listing || listing.status === 'removed') {
    throw new AppError('Listing not found.', 404);
  }

  const existing = await Favourite.findOne({ user: req.user._id, listing: listingId });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({
      success: true,
      isFavourited: false,
      message: 'Removed from favourites.',
    });
  }

  await Favourite.create({ user: req.user._id, listing: listingId });
  return res.status(201).json({
    success: true,
    isFavourited: true,
    message: 'Added to favourites.',
  });
});

module.exports = { getFavourites, toggleFavourite };
