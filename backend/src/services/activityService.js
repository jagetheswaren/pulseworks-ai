const ActivityLog = require('../models/ActivityLog');
const { logAudit } = require('../utils/logger');

let ioInstance = null;

const setSocketIo = (io) => {
  ioInstance = io;
};

const getSocketIo = () => ioInstance;

const recordActivity = async ({
  userId = null,
  action,
  description,
  entityType,
  entityId = null,
  endpoint = null,
  metadata = {},
  emitToWorkspace = true,
  targetUserIds = [],
}) => {
  logAudit({
    action,
    message: description,
    userId,
    endpoint,
    entityType,
    entityId,
  });

  const entry = await ActivityLog.create({
    user: userId,
    action,
    description,
    entityType,
    entityId,
    metadata,
  });

  const populated = await ActivityLog.findById(entry._id).populate('user', 'name email role avatar');

  if (emitToWorkspace && ioInstance) {
    const rooms = new Set(['admins']);
    if (userId) rooms.add(`user:${userId}`);
    (targetUserIds || []).forEach((id) => {
      if (id) rooms.add(`user:${id}`);
    });
    ioInstance.to(Array.from(rooms)).emit('activity_created', populated);
  }

  return populated;
};

module.exports = {
  setSocketIo,
  getSocketIo,
  recordActivity,
};
