const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const env = require('../config/env');
const { COOKIE_NAME } = require('../middleware/authMiddleware');
const { recordActivity } = require('../services/activityService');
const { logAudit } = require('../utils/logger');

const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const getCookieOptions = (req) => {
  const isProd = env.nodeEnv === 'production';
  const origin = req?.get?.('origin') || '';
  const isHttpsOrigin = origin.startsWith('https://');
  const crossSite = isProd || isHttpsOrigin;
  return {
    httpOnly: true,
    secure: crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    path: '/',
  };
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration always assigns 'member' role
  const user = await User.create({
    name,
    email,
    password,
    role: 'member',
  });

  const token = signToken(user._id);
  res.cookie(COOKIE_NAME, token, getCookieOptions(req));

  await recordActivity({
    userId: user._id,
    action: 'user_registered',
    description: `${user.name} joined the workspace`,
    entityType: 'auth',
    entityId: user._id,
    endpoint: 'POST /api/v1/auth/register',
  });

  return sendSuccess(res, 201, 'Account created successfully', { user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    logAudit({
      level: 'warn',
      action: 'login_failed',
      message: `Failed login attempt for email ${email}`,
      endpoint: 'POST /api/v1/auth/login',
    });
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    logAudit({
      level: 'warn',
      action: 'login_failed',
      message: 'Failed login attempt due to invalid password',
      userId: user._id,
      endpoint: 'POST /api/v1/auth/login',
    });
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    logAudit({
      level: 'warn',
      action: 'login_blocked_inactive',
      message: 'Deactivated user attempted to log in',
      userId: user._id,
      endpoint: 'POST /api/v1/auth/login',
    });
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const token = signToken(user._id);
  res.cookie(COOKIE_NAME, token, getCookieOptions(req));

  await recordActivity({
    userId: user._id,
    action: 'user_login',
    description: `${user.name} signed in`,
    entityType: 'auth',
    entityId: user._id,
    endpoint: 'POST /api/v1/auth/login',
    emitToWorkspace: false,
  });

  const safeUser = user.toJSON();
  return sendSuccess(res, 200, 'Logged in successfully', { user: safeUser });
});

const logout = asyncHandler(async (req, res) => {
  const { httpOnly, secure, sameSite, path } = getCookieOptions(req);
  res.clearCookie(COOKIE_NAME, {
    httpOnly,
    secure,
    sameSite,
    path,
  });

  if (req.user) {
    await recordActivity({
      userId: req.user._id,
      action: 'user_logout',
      description: `${req.user.name} signed out`,
      entityType: 'auth',
      entityId: req.user._id,
      endpoint: 'POST /api/v1/auth/logout',
      emitToWorkspace: false,
    });
  }

  return sendSuccess(res, 200, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Current user retrieved', { user: req.user });
});

const getSession = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return sendSuccess(res, 200, 'No active session', { authenticated: false, user: null });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return sendSuccess(res, 200, 'No active session', { authenticated: false, user: null });
    }
    return sendSuccess(res, 200, 'Active session', { authenticated: true, user });
  } catch {
    return sendSuccess(res, 200, 'No active session', { authenticated: false, user: null });
  }
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  await recordActivity({
    userId: user._id,
    action: 'password_changed',
    description: `${user.name} updated their password`,
    entityType: 'auth',
    entityId: user._id,
    endpoint: 'PATCH /api/v1/auth/password',
    emitToWorkspace: false,
  });

  return sendSuccess(res, 200, 'Password updated successfully');
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  getSession,
  changePassword,
};
