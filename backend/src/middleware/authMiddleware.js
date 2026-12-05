const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');

const COOKIE_NAME = 'pw_token';

const authenticateUser = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication session.');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  req.user = user;
  next();
});

const authorizeRole = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'Access denied. You do not have permission to perform this action.'));
  }
  return next();
};

const verifyCsrfOrigin = (req, _res, next) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const origin = req.get('origin');
  const referer = req.get('referer');
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (origin && !allowedOrigins.includes(origin)) {
    return next(new ApiError(403, 'Cross-origin state-changing request blocked.'));
  }

  if (!origin && referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.includes(refOrigin)) {
        return next(new ApiError(403, 'Cross-origin state-changing request blocked.'));
      }
    } catch {
      return next(new ApiError(403, 'Invalid request referer.'));
    }
  }

  return next();
};

module.exports = {
  COOKIE_NAME,
  authenticateUser,
  authorizeRole,
  verifyCsrfOrigin,
};
