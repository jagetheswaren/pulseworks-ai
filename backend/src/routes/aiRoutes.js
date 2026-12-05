const express = require('express');
const { summarizeTaskController, askDocumentsController } = require('../controllers/aiController');
const { authenticateUser } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimitMiddleware');
const validate = require('../middleware/validateMiddleware');
const { askDocumentsSchema } = require('../validators/chatValidator');

const router = express.Router();

router.use(authenticateUser);
router.use(aiLimiter);

router.post('/tasks/:taskId/summarize', summarizeTaskController);
router.post('/tasks/:taskId/ask-documents', validate(askDocumentsSchema), askDocumentsController);

module.exports = router;
