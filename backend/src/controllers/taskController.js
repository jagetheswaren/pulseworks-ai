const Task = require('../models/Task');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { recordActivity, getSocketIo } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isTaskAuthorized = (task, user) => {
  if (user.role === 'admin') return true;
  const userId = String(user._id);
  const createdById = String(task.createdBy?._id || task.createdBy);
  const assignedToId = task.assignedTo ? String(task.assignedTo._id || task.assignedTo) : null;
  return createdById === userId || assignedToId === userId;
};

const emitTaskRoomEvent = (event, task) => {
  const io = getSocketIo();
  if (!io || !task) return;
  const rooms = new Set(['admins']);
  const createdById = task.createdBy?._id || task.createdBy;
  const assignedToId = task.assignedTo?._id || task.assignedTo;
  if (createdById) rooms.add(`user:${createdById}`);
  if (assignedToId) rooms.add(`user:${assignedToId}`);
  io.to(Array.from(rooms)).emit(event, task);
};

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate, assignedTo } = req.body;

  if (assignedTo && req.user.role !== 'admin' && String(assignedTo) !== String(req.user._id)) {
    throw new ApiError(403, 'Only administrators can assign tasks to other members.');
  }

  let validAssignee = null;
  if (assignedTo) {
    validAssignee = await User.findById(assignedTo);
    if (!validAssignee || !validAssignee.isActive) {
      throw new ApiError(400, 'Assigned user does not exist or is inactive.');
    }
  }

  const task = await Task.create({
    title,
    description,
    status,
    priority,
    dueDate,
    assignedTo: validAssignee ? validAssignee._id : null,
    createdBy: req.user._id,
  });

  const populated = await Task.findById(task._id)
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar');

  await recordActivity({
    userId: req.user._id,
    action: 'task_created',
    description: `${req.user.name} created task "${task.title}"`,
    entityType: 'task',
    entityId: task._id,
    endpoint: 'POST /api/v1/tasks',
    targetUserIds: validAssignee ? [validAssignee._id] : [],
  });

  if (validAssignee && String(validAssignee._id) !== String(req.user._id)) {
    await createNotification({
      recipientId: validAssignee._id,
      senderId: req.user._id,
      title: 'New Task Assigned',
      message: `${req.user.name} assigned "${task.title}" to you.`,
      type: 'task_assigned',
      relatedTask: task._id,
    });
  }

  emitTaskRoomEvent('task_created', populated);

  return sendSuccess(res, 201, 'Task created successfully', { task: populated });
});

const getTasks = asyncHandler(async (req, res) => {
  const {
    search = '',
    status = '',
    priority = '',
    assignedTo = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 12,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const match = {};

  if (req.user.role !== 'admin') {
    match.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
  }

  if (typeof search === 'string' && search.trim()) {
    match.title = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
  }

  if (typeof status === 'string' && ['pending', 'in_progress', 'completed'].includes(status)) {
    match.status = status;
  }

  if (typeof priority === 'string' && ['low', 'medium', 'high'].includes(priority)) {
    match.priority = priority;
  }

  if (typeof assignedTo === 'string' && assignedTo && req.user.role === 'admin') {
    if (assignedTo === 'unassigned') {
      match.assignedTo = null;
    } else if (/^[a-fA-F0-9]{24}$/.test(assignedTo)) {
      match.assignedTo = assignedTo;
    } else {
      throw new ApiError(400, 'Invalid assignee filter ID');
    }
  }

  const direction = sortOrder === 'asc' ? 1 : -1;

  let tasks;
  const total = await Task.countDocuments(match);

  if (sortBy === 'priority') {
    const pipeline = [
      { $match: match },
      {
        $addFields: {
          priorityWeight: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityWeight: direction, createdAt: -1 } },
      { $skip: skip },
      { $limit: limitNum },
    ];
    const agg = await Task.aggregate(pipeline);
    tasks = await Task.populate(agg, [
      { path: 'assignedTo', select: 'name email role avatar' },
      { path: 'createdBy', select: 'name email role avatar' },
    ]);
  } else {
    const allowedSortFields = ['createdAt', 'updatedAt', 'dueDate', 'title', 'status'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    tasks = await Task.find(match)
      .populate('assignedTo', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .sort({ [sortField]: direction, _id: -1 })
      .skip(skip)
      .limit(limitNum);
  }

  return sendSuccess(
    res,
    200,
    'Tasks retrieved',
    { tasks },
    {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    }
  );
});

const getTaskStats = asyncHandler(async (req, res) => {
  const scopeMatch =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };

  const now = new Date();

  const [statusCounts, priorityCounts, overdueCount, recentTasks, memberBreakdown] = await Promise.all([
    Task.aggregate([{ $match: scopeMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: scopeMatch }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.countDocuments({
      ...scopeMatch,
      status: { $ne: 'completed' },
      dueDate: { $lt: now, $ne: null },
    }),
    Task.find(scopeMatch)
      .populate('assignedTo', 'name email role avatar')
      .populate('createdBy', 'name email role avatar')
      .sort({ updatedAt: -1 })
      .limit(6),
    Task.aggregate([
      { $match: { ...scopeMatch, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          name: '$user.name',
          email: '$user.email',
          total: 1,
          completed: 1,
          inProgress: 1,
          pending: 1,
        },
      },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const byStatus = { pending: 0, in_progress: 0, completed: 0 };
  statusCounts.forEach((s) => {
    if (s._id in byStatus) byStatus[s._id] = s.count;
  });

  const byPriority = { low: 0, medium: 0, high: 0 };
  priorityCounts.forEach((p) => {
    if (p._id in byPriority) byPriority[p._id] = p.count;
  });

  const total = byStatus.pending + byStatus.in_progress + byStatus.completed;

  return sendSuccess(res, 200, 'Task statistics retrieved', {
    stats: {
      total,
      pending: byStatus.pending,
      in_progress: byStatus.in_progress,
      completed: byStatus.completed,
      overdue: overdueCount,
      byPriority,
      byMember: memberBreakdown,
    },
    recentTasks,
  });
});

const getAssignedTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ assignedTo: req.user._id })
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar')
    .sort({ dueDate: 1, createdAt: -1 });

  return sendSuccess(res, 200, 'Assigned tasks retrieved', { tasks });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar')
    .populate('attachments.uploadedBy', 'name email');

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You are not authorized to view this task.');
  }

  return sendSuccess(res, 200, 'Task retrieved', { task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You are not authorized to update this task.');
  }

  const { title, description, status, priority, dueDate, assignedTo } = req.body;

  if (
    assignedTo !== undefined &&
    req.user.role !== 'admin' &&
    String(assignedTo || '') !== String(task.assignedTo || '')
  ) {
    throw new ApiError(403, 'Only administrators can reassign tasks.');
  }

  const previousStatus = task.status;
  const previousAssignee = task.assignedTo ? String(task.assignedTo) : null;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate;

  if (assignedTo !== undefined) {
    if (assignedTo === null) {
      task.assignedTo = null;
    } else {
      const target = await User.findById(assignedTo);
      if (!target || !target.isActive) {
        throw new ApiError(400, 'Assigned user does not exist or is inactive.');
      }
      task.assignedTo = target._id;
    }
  }

  await task.save();

  const populated = await Task.findById(task._id)
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar');

  const isCompletedNow = status === 'completed' && previousStatus !== 'completed';
  const action = isCompletedNow ? 'task_completed' : 'task_updated';
  const desc = isCompletedNow
    ? `${req.user.name} marked "${task.title}" as completed`
    : `${req.user.name} updated "${task.title}"`;

  await recordActivity({
    userId: req.user._id,
    action,
    description: desc,
    entityType: 'task',
    entityId: task._id,
    endpoint: `PATCH /api/v1/tasks/${task._id}`,
    targetUserIds: [task.createdBy, task.assignedTo],
  });

  if (task.assignedTo && String(task.assignedTo._id) !== previousAssignee) {
    await createNotification({
      recipientId: task.assignedTo._id,
      senderId: req.user._id,
      title: 'Task Assigned to You',
      message: `${req.user.name} assigned "${task.title}" to you.`,
      type: 'task_assigned',
      relatedTask: task._id,
    });
  } else if (status && status !== previousStatus) {
    const notifyIds = new Set();
    if (task.assignedTo) notifyIds.add(String(task.assignedTo._id));
    if (task.createdBy) notifyIds.add(String(task.createdBy._id));
    notifyIds.delete(String(req.user._id));

    for (const recipientId of notifyIds) {
      await createNotification({
        recipientId,
        senderId: req.user._id,
        title: isCompletedNow ? 'Task Completed' : 'Task Status Updated',
        message: `${req.user.name} changed "${task.title}" to ${status.replace('_', ' ')}.`,
        type: isCompletedNow ? 'task_completed' : 'task_updated',
        relatedTask: task._id,
      });
    }
  }

  emitTaskRoomEvent(isCompletedNow ? 'task_completed' : 'task_updated', populated);

  return sendSuccess(res, 200, 'Task updated successfully', { task: populated });
});

const assignTask = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  let targetUser = null;
  if (assignedTo) {
    targetUser = await User.findById(assignedTo);
    if (!targetUser || !targetUser.isActive) {
      throw new ApiError(400, 'Assigned user does not exist or is inactive.');
    }
  }

  task.assignedTo = targetUser ? targetUser._id : null;
  await task.save();

  const populated = await Task.findById(task._id)
    .populate('assignedTo', 'name email role avatar')
    .populate('createdBy', 'name email role avatar');

  await recordActivity({
    userId: req.user._id,
    action: 'task_assigned',
    description: targetUser
      ? `${req.user.name} assigned "${task.title}" to ${targetUser.name}`
      : `${req.user.name} unassigned "${task.title}"`,
    entityType: 'task',
    entityId: task._id,
    endpoint: `POST /api/v1/tasks/${task._id}/assign`,
    targetUserIds: [task.createdBy, targetUser?._id],
  });

  if (targetUser) {
    await createNotification({
      recipientId: targetUser._id,
      senderId: req.user._id,
      title: 'Task Assigned',
      message: `${req.user.name} assigned "${task.title}" to you.`,
      type: 'task_assigned',
      relatedTask: task._id,
    });
  }

  emitTaskRoomEvent('task_assigned', populated);

  return sendSuccess(res, 200, 'Task assignment updated', { task: populated });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (isCloudinaryConfigured() && task.attachments?.length) {
    for (const att of task.attachments) {
      if (att.publicId) {
        try {
          await cloudinary.uploader.destroy(att.publicId, {
            resource_type: att.resourceType || 'image',
          });
        } catch {
          // Continue deletion even if remote asset cleanup fails
        }
      }
    }
  }

  const title = task.title;
  await task.deleteOne();

  await recordActivity({
    userId: req.user._id,
    action: 'task_deleted',
    description: `${req.user.name} deleted task "${title}"`,
    entityType: 'task',
    entityId: req.params.id,
    endpoint: `DELETE /api/v1/tasks/${req.params.id}`,
  });

  return sendSuccess(res, 200, 'Task deleted successfully');
});

module.exports = {
  isTaskAuthorized,
  createTask,
  getTasks,
  getTaskStats,
  getAssignedTasks,
  getTaskById,
  updateTask,
  assignTask,
  deleteTask,
};
