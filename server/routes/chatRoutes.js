const express = require('express');
const { body } = require('express-validator');
const {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { messageLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(protect);

router.get('/', getConversations);
router.post('/', createOrGetConversation);
router.get('/:id/messages', getMessages);
router.post(
  '/:id/messages',
  messageLimiter,
  [body('text').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be between 1 and 2000 characters.')],
  validate,
  sendMessage
);

module.exports = router;
