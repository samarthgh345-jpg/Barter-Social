const mongoose = require('mongoose');
const Review = require('../models/Review');
const User = require('../models/User');

const recalculateUserRating = async (userId) => {
  const objectId = new mongoose.Types.ObjectId(userId);
  const stats = await Review.aggregate([
    { $match: { reviewee: objectId, isHidden: false } },
    {
      $group: {
        _id: '$reviewee',
        average: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await User.findByIdAndUpdate(userId, {
      ratingAverage: Math.round(stats[0].average * 10) / 10,
      ratingCount: stats[0].count,
    });
  } else {
    await User.findByIdAndUpdate(userId, {
      ratingAverage: 0,
      ratingCount: 0,
    });
  }
};

module.exports = { recalculateUserRating };
