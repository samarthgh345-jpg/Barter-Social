const express = require('express');
const { body } = require('express-validator');
const { createReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { REPORT_REASONS } = require('../utils/constants');

const router = express.Router();

router.post(
  '/',
  protect,
  [
    body('targetType').isIn(['listing', 'user', 'review']).withMessage('Invalid target type.'),
    body('targetId').isMongoId().withMessage('Valid target ID is required.'),
    body('reason').isIn(REPORT_REASONS).withMessage('Please select a valid reason.'),
    body('details').optional().trim().isLength({ max: 1000 }).withMessage('Details cannot exceed 1000 characters.'),
  ],
  validate,
  createReport
);

module.exports = router;
