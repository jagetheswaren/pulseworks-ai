const ActivityLog = require('../models/ActivityLog');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');

const getActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  let filter = {};

  if (req.user.role !== 'admin') {
    const userTasks = await Task.find({
      $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }],
    }).select('_id');

    const taskIds = userTasks.map((t) => t._id);
    filter = {
      $or: [
        { user: req.user._id },
        { entityType: 'task', entityId: { $in: taskIds } },
        { entityType: 'upload', entityId: { $in: taskIds } },
      ],
    };
  }

  const activities = await ActivityLog.find(filter)
    .populate('user', 'name email role avatar')
    .sort({ timestamp: -1 })
    .limit(limit);

  return sendSuccess(res, 200, 'Activity feed retrieved', { activities });
});

module.exports = {
  getActivity,
};
