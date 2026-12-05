const { z } = require('zod');

const sendMessageSchema = z.object({
  content: z
    .string({ required_error: 'Message content is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message cannot exceed 2000 characters'),
});

const askDocumentsSchema = z.object({
  question: z
    .string({ required_error: 'Question is required' })
    .trim()
    .min(3, 'Question must be at least 3 characters')
    .max(500, 'Question cannot exceed 500 characters'),
});

module.exports = {
  sendMessageSchema,
  askDocumentsSchema,
};
