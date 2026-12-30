const express = require('express');
const { body } = require('express-validator');
const {
  getPublicProfile,
  updateProfile,
  uploadAvatar,
  getDashboardStats,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/me/dashboard', protect, getDashboardStats);
router.put(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters.'),
    body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters.'),
    body('location').optional().trim().isLength({ max: 120 }).withMessage('Location cannot exceed 120 characters.'),
    body('phone').optional().trim().isLength({ max: 30 }).withMessage('Phone cannot exceed 30 characters.'),
    body('skills').optional().isArray({ max: 15 }).withMessage('Skills must be a list of up to 15 items.'),
  ],
  validate,
  updateProfile
);
router.post('/me/avatar', protect, upload.single('avatar'), uploadAvatar);
router.get('/:id', getPublicProfile);

module.exports = router;
