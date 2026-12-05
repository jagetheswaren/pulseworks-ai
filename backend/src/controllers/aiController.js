const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { isTaskAuthorized } = require('./taskController');
const { summarizeTask, askTaskDocuments } = require('../services/aiService');
const { recordActivity } = require('../services/activityService');

const summarizeTaskController = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You cannot summarize this task.');
  }

  const aiSummary = await summarizeTask(task);
  task.aiSummary = aiSummary;
  await task.save();

  await recordActivity({
    userId: req.user._id,
    action: 'ai_summarize',
    description: `${req.user.name} generated an AI summary for "${task.title}"`,
    entityType: 'ai',
    entityId: task._id,
    endpoint: `POST /api/v1/ai/tasks/${taskId}/summarize`,
    emitToWorkspace: false,
  });

  return sendSuccess(res, 200, 'AI summary generated', { aiSummary });
});

const askDocumentsController = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { question } = req.body;

  const task = await Task.findById(taskId).select('+attachments.extractedText');
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You cannot query attachments on this task.');
  }

  const result = await askTaskDocuments({
    taskTitle: task.title,
    attachmentsWithText: task.attachments || [],
    question,
  });

  await recordActivity({
    userId: req.user._id,
    action: 'ai_ask_documents',
    description: `${req.user.name} queried task documents on "${task.title}"`,
    entityType: 'ai',
    entityId: task._id,
    endpoint: `POST /api/v1/ai/tasks/${taskId}/ask-documents`,
    emitToWorkspace: false,
  });

  return sendSuccess(res, 200, 'Document answer generated', result);
});

module.exports = {
  summarizeTaskController,
  askDocumentsController,
};
