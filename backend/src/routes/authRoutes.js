const express = require('express');
const { register, login, logout, getMe, getSession, changePassword } = require('../controllers/authController');
const { authenticateUser } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const { registerSchema, loginSchema, changePasswordSchema } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/session', getSession);
router.get('/me', authenticateUser, getMe);
router.patch('/password', authLimiter, authenticateUser, validate(changePasswordSchema), changePassword);

module.exports = router;
