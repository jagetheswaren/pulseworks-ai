const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');

const getNotifications = asyncHandler(async (req, res) => {
  const { type = '', limit = 30 } = req.query;
  const filter = { recipient: req.user._id };

  if (type && ['task_assigned', 'task_updated', 'task_completed', 'new_message', 'admin_event'].includes(type)) {
    filter.type = type;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('sender', 'name email avatar')
      .populate('relatedTask', 'title status priority')
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Number(limit) || 30)),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, 200, 'Notifications retrieved', {
    notifications,
    unreadCount,
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  return sendSuccess(res, 200, 'Notification marked as read', { notification });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  return sendSuccess(res, 200, 'All notifications marked as read');
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
