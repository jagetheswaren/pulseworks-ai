const express = require('express');
const { getActivity } = require('../controllers/activityController');
const { authenticateUser } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateUser);

router.get('/', getActivity);

module.exports = router;
