const User = require('../models/User');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { recordActivity, getSocketIo } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listUsers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const filter = {};
  if (typeof search === 'string' && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();

  const taskCounts = await Task.aggregate([
    { $match: { assignedTo: { $ne: null } } },
    { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(taskCounts.map((item) => [String(item._id), item.count]));

  const enriched = users.map((u) => {
    const { password, __v, ...safe } = u;
    return {
      ...safe,
      assignedTaskCount: countMap.get(String(u._id)) || 0,
    };
  });

  return sendSuccess(res, 200, 'Users retrieved', { users: enriched });
});

const listDirectory = asyncHandler(async (_req, res) => {
  const users = await User.find({ isActive: true })
    .select('name email role avatar')
    .sort({ name: 1 })
    .lean();

  return sendSuccess(res, 200, 'Workspace directory retrieved', { users });
});

const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== 'admin' && String(req.user._id) !== String(id)) {
    throw new ApiError(403, 'Access denied. You can only view your own profile.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const assignedTaskCount = await Task.countDocuments({ assignedTo: user._id });

  return sendSuccess(res, 200, 'User retrieved', {
    user: {
      ...user.toJSON(),
      assignedTaskCount,
    },
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  if (targetUser.isPrimaryAdmin && role !== 'admin') {
    throw new ApiError(403, 'The primary administrator account cannot be demoted.');
  }

  if (String(targetUser._id) === String(req.user._id) && role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin role.');
  }

  const prevRole = targetUser.role;
  targetUser.role = role;
  await targetUser.save();

  await recordActivity({
    userId: req.user._id,
    action: 'user_role_updated',
    description: `${req.user.name} changed ${targetUser.name}'s role from ${prevRole} to ${role}`,
    entityType: 'user',
    entityId: targetUser._id,
    endpoint: `PATCH /api/v1/users/${id}/role`,
  });

  await createNotification({
    recipientId: targetUser._id,
    senderId: req.user._id,
    title: 'Role Updated',
    message: `Your workspace role was updated to ${role}.`,
    type: 'admin_event',
  });

  return sendSuccess(res, 200, 'User role updated', { user: targetUser });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  if (targetUser.isPrimaryAdmin && !isActive) {
    throw new ApiError(403, 'The primary administrator account cannot be deactivated.');
  }

  if (String(targetUser._id) === String(req.user._id) && !isActive) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  targetUser.isActive = isActive;
  await targetUser.save();

  const statusLabel = isActive ? 'activated' : 'deactivated';

  await recordActivity({
    userId: req.user._id,
    action: 'user_status_updated',
    description: `${req.user.name} ${statusLabel} ${targetUser.name}'s account`,
    entityType: 'user',
    entityId: targetUser._id,
    endpoint: `PATCH /api/v1/users/${id}/status`,
  });

  if (!isActive) {
    const io = getSocketIo();
    if (io) {
      io.to(`user:${targetUser._id}`).emit('account_deactivated', {
        message: 'Your account has been deactivated by an administrator.',
      });
      io.in(`user:${targetUser._id}`).disconnectSockets(true);
    }
  }

  return sendSuccess(res, 200, `User account ${statusLabel}`, { user: targetUser });
});

const getUserTasks = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const tasks = await Task.find({ assignedTo: id })
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'User tasks retrieved', { tasks });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const { name, avatar, notificationPrefs } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;
  if (notificationPrefs !== undefined) {
    user.notificationPrefs = {
      ...user.notificationPrefs.toObject(),
      ...notificationPrefs,
    };
  }

  await user.save();

  await recordActivity({
    userId: user._id,
    action: 'profile_updated',
    description: `${user.name} updated their profile settings`,
    entityType: 'user',
    entityId: user._id,
    endpoint: 'PATCH /api/v1/users/me',
    emitToWorkspace: false,
  });

  return sendSuccess(res, 200, 'Profile updated successfully', { user });
});

module.exports = {
  listUsers,
  listDirectory,
  getUserById,
  updateUserRole,
  updateUserStatus,
  getUserTasks,
  updateMyProfile,
};
