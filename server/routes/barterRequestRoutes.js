const express = require('express');
const { body } = require('express-validator');
const {
  createBarterRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getRequestById,
  updateRequestStatus,
} = require('../controllers/barterRequestController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/incoming', getIncomingRequests);
router.get('/outgoing', getOutgoingRequests);
router.get('/:id', getRequestById);

router.post(
  '/',
  [
    body('requestedListingId').isMongoId().withMessage('Valid requested listing ID is required.'),
    body('offeredListingId').isMongoId().withMessage('Valid offered listing ID is required.'),
    body('message').optional().trim().isLength({ max: 1000 }).withMessage('Message cannot exceed 1000 characters.'),
  ],
  validate,
  createBarterRequest
);

router.patch(
  '/:id/status',
  [
    body('status').isIn(['accepted', 'rejected', 'cancelled']).withMessage('Status must be accepted, rejected, or cancelled.'),
    body('note').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  updateRequestStatus
);

module.exports = router;
