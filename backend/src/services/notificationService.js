const Notification = require('../models/Notification');
const { getSocketIo } = require('./activityService');

const createNotification = async ({
  recipientId,
  senderId = null,
  title,
  message,
  type,
  relatedTask = null,
}) => {
  if (!recipientId) return null;
  if (senderId && String(recipientId) === String(senderId)) {
    return null;
  }

  const notification = await Notification.create({
    recipient: recipientId,
    sender: senderId,
    title,
    message,
    type,
    relatedTask,
  });

  const populated = await Notification.findById(notification._id)
    .populate('sender', 'name email avatar')
    .populate('relatedTask', 'title status priority');

  const io = getSocketIo();
  if (io) {
    io.to(`user:${recipientId}`).emit('new_notification', populated);
  }

  return populated;
};

module.exports = {
  createNotification,
};
