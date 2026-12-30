const express = require('express');
const { body } = require('express-validator');
const { createReview, getUserReviews, getMyReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/user/:userId', getUserReviews);
router.get('/mine', protect, getMyReviews);
router.post(
  '/',
  protect,
  [
    body('tradeId').isMongoId().withMessage('Valid trade ID is required.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters.'),
  ],
  validate,
  createReview
);

module.exports = router;
