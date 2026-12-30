const express = require('express');
const { body } = require('express-validator');
const {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  getListings,
  moderateListing,
  getTrades,
  getReports,
  updateReport,
  getReviews,
  moderateReview,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Every admin route requires authentication AND admin role
router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);
router.patch(
  '/users/:id/status',
  [
    body('isSuspended').isBoolean().withMessage('isSuspended must be a boolean.'),
    body('suspensionReason').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  updateUserStatus
);
router.get('/listings', getListings);
router.patch('/listings/:id', moderateListing);
router.get('/trades', getTrades);
router.get('/reports', getReports);
router.patch('/reports/:id', updateReport);
router.get('/reviews', getReviews);
router.patch('/reviews/:id', moderateReview);

module.exports = router;
