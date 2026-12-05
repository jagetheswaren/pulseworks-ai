const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'application/pdf': ['.pdf'],
};

const verifyFileSignature = (buffer, mimeType) => {
  if (!buffer || buffer.length < 4) return false;

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }

  return false;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ALLOWED_MIME_TYPES[file.mimetype];

    if (!allowedExts || !allowedExts.includes(ext)) {
      return cb(new ApiError(400, 'Invalid file type. Only PNG, JPG, and PDF files are allowed.'));
    }

    return cb(null, true);
  },
});

module.exports = {
  upload,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  verifyFileSignature,
};
