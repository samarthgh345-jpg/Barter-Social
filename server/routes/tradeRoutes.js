const express = require('express');
const { body } = require('express-validator');
const {
  getMyTrades,
  getTradeById,
  updateTradeDetails,
  confirmTradeCompletion,
  cancelTrade,
} = require('../controllers/tradeController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getMyTrades);
router.get('/:id', getTradeById);
router.patch(
  '/:id/details',
  [
    body('agreedNotes').optional().trim().isLength({ max: 1000 }),
    body('meetupDetails').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  updateTradeDetails
);
router.post('/:id/confirm-complete', confirmTradeCompletion);
router.post(
  '/:id/cancel',
  [body('reason').optional().trim().isLength({ max: 500 })],
  validate,
  cancelTrade
);

module.exports = router;
