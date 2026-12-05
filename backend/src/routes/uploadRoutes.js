const express = require('express');
const { uploadTaskAttachment, deleteTaskAttachment } = require('../controllers/uploadController');
const { authenticateUser } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(authenticateUser);

router.post('/task/:taskId', upload.single('file'), uploadTaskAttachment);
router.delete('/:attachmentId', deleteTaskAttachment);

module.exports = router;
