const pdfParse = require('pdf-parse');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { verifyFileSignature } = require('../middleware/uploadMiddleware');
const { isTaskAuthorized } = require('./taskController');
const { recordActivity } = require('../services/activityService');

const uploadBufferToCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      return resolve(result);
    });
    stream.end(buffer);
  });

const uploadTaskAttachment = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You cannot upload attachments to this task.');
  }

  if (!req.file) {
    throw new ApiError(400, 'Please select a file to upload.');
  }

  if (!verifyFileSignature(req.file.buffer, req.file.mimetype)) {
    throw new ApiError(400, 'File signature does not match its declared file type.');
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
    );
  }

  let extractedText = '';
  if (req.file.mimetype === 'application/pdf') {
    try {
      const parsed = await pdfParse(Uint8Array.from(req.file.buffer));
      extractedText = (parsed?.text || '').trim().slice(0, 20000);
    } catch {
      extractedText = '';
    }
  }

  const isPdf = req.file.mimetype === 'application/pdf';
  const result = await uploadBufferToCloudinary(req.file.buffer, {
    folder: 'pulseworks-ai/tasks',
    resource_type: isPdf ? 'raw' : 'image',
    use_filename: true,
    unique_filename: true,
  });

  const attachmentData = {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type || (isPdf ? 'raw' : 'image'),
    name: req.file.originalname,
    size: req.file.size,
    mimeType: req.file.mimetype,
    extractedText,
    uploadedBy: req.user._id,
    uploadedAt: new Date(),
  };

  task.attachments.push(attachmentData);
  await task.save();

  const savedAttachment = task.attachments[task.attachments.length - 1];

  await recordActivity({
    userId: req.user._id,
    action: 'file_uploaded',
    description: `${req.user.name} attached "${req.file.originalname}" to "${task.title}"`,
    entityType: 'upload',
    entityId: task._id,
    endpoint: `POST /api/v1/uploads/task/${taskId}`,
    targetUserIds: [task.createdBy, task.assignedTo],
  });

  const safeAttachment = savedAttachment.toObject();
  delete safeAttachment.extractedText;

  return sendSuccess(res, 201, 'File uploaded successfully', {
    attachment: safeAttachment,
  });
});

const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const { attachmentId } = req.params;
  const task = await Task.findOne({ 'attachments._id': attachmentId });

  if (!task) {
    throw new ApiError(404, 'Attachment not found');
  }

  if (!isTaskAuthorized(task, req.user)) {
    throw new ApiError(403, 'Access denied. You cannot remove attachments from this task.');
  }

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found');
  }

  if (
    req.user.role !== 'admin' &&
    String(attachment.uploadedBy) !== String(req.user._id) &&
    String(task.createdBy) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You can only remove attachments you uploaded.');
  }

  if (isCloudinaryConfigured() && attachment.publicId) {
    try {
      await cloudinary.uploader.destroy(attachment.publicId, {
        resource_type: attachment.resourceType || 'image',
      });
    } catch {
      // Allow removing DB reference even if remote file was already removed
    }
  }

  const fileName = attachment.name;
  attachment.deleteOne();
  await task.save();

  await recordActivity({
    userId: req.user._id,
    action: 'file_deleted',
    description: `${req.user.name} removed attachment "${fileName}" from "${task.title}"`,
    entityType: 'upload',
    entityId: task._id,
    endpoint: `DELETE /api/v1/uploads/${attachmentId}`,
    targetUserIds: [task.createdBy, task.assignedTo],
  });

  return sendSuccess(res, 200, 'Attachment removed successfully');
});

module.exports = {
  uploadTaskAttachment,
  deleteTaskAttachment,
};
