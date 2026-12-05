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
    ioInstance.to('workspace').emit('activity_created', populated);
  }

  return populated;
};

module.exports = {
  setSocketIo,
  getSocketIo,
  recordActivity,
};
