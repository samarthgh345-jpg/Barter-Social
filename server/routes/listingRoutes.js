const express = require('express');
const { body } = require('express-validator');
const {
  getListingMeta,
  getListings,
  getMyListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
} = require('../controllers/listingController');
const { protect, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { CATEGORIES, LISTING_TYPES, LISTING_CONDITIONS } = require('../utils/constants');

const router = express.Router();

router.get('/meta', getListingMeta);
router.get('/mine', protect, getMyListings);
router.get('/', optionalAuth, getListings);
router.get('/:id', optionalAuth, getListingById);

router.post(
  '/',
  protect,
  upload.array('images', 6),
  [
    body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters.'),
    body('description').trim().isLength({ min: 10, max: 2500 }).withMessage('Description must be at least 10 characters.'),
    body('type').optional().isIn(LISTING_TYPES).withMessage('Type must be product or service.'),
    body('category').isIn(CATEGORIES).withMessage('Please select a valid category.'),
    body('condition').optional().isIn(LISTING_CONDITIONS).withMessage('Invalid condition value.'),
    body('offering').trim().isLength({ min: 2, max: 240 }).withMessage('Please describe what you are offering.'),
    body('wantedExchange').trim().isLength({ min: 2, max: 400 }).withMessage('Please specify what you want in exchange.'),
    body('location').trim().isLength({ min: 2, max: 120 }).withMessage('Location is required.'),
  ],
  validate,
  createListing
);

router.put(
  '/:id',
  protect,
  upload.array('images', 6),
  [
    body('title').optional().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters.'),
    body('description').optional().trim().isLength({ min: 10, max: 2500 }).withMessage('Description must be at least 10 characters.'),
    body('type').optional().isIn(LISTING_TYPES).withMessage('Type must be product or service.'),
    body('category').optional().isIn(CATEGORIES).withMessage('Please select a valid category.'),
    body('condition').optional().isIn(LISTING_CONDITIONS).withMessage('Invalid condition value.'),
    body('offering').optional().trim().isLength({ min: 2, max: 240 }),
    body('wantedExchange').optional().trim().isLength({ min: 2, max: 400 }),
    body('location').optional().trim().isLength({ min: 2, max: 120 }),
  ],
  validate,
  updateListing
);

router.delete('/:id', protect, deleteListing);

module.exports = router;
