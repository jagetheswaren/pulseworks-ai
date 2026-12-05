const express = require('express');
const { getConversations, getMessages, sendMessage } = require('../controllers/chatController');
const { authenticateUser } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { sendMessageSchema } = require('../validators/chatValidator');

const router = express.Router();

router.use(authenticateUser);

router.get('/conversations', getConversations);
router.get('/:conversationId/messages', getMessages);
router.post('/:conversationId/messages', validate(sendMessageSchema), sendMessage);

module.exports = router;
