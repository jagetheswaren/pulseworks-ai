const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be 3-120 characters')
    .max(120, 'Title must be 3-120 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description cannot exceed 5000 characters')
    .optional()
    .default(''),
  status: z.enum(['pending', 'in_progress', 'completed']).optional().default('pending'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z
    .union([z.string().min(1), z.date(), z.null(), z.literal('')])
    .optional()
    .transform((val) => {
      if (!val || val === '') return null;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? 'INVALID_DATE' : d;
    })
    .refine((val) => val !== 'INVALID_DATE', { message: 'Invalid due date' }),
  assignedTo: z
    .union([z.string().regex(objectIdRegex, 'Invalid assignee ID'), z.null(), z.literal('')])
    .optional()
    .transform((val) => (val === '' || !val ? null : val)),
});

const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be 3-120 characters')
    .max(120, 'Title must be 3-120 characters')
    .optional(),
  description: z
    .string()
    .trim()
    .max(5000, 'Description cannot exceed 5000 characters')
    .optional(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z
    .union([z.string(), z.date(), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (!val || val === '') return null;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? 'INVALID_DATE' : d;
    })
    .refine((val) => val !== 'INVALID_DATE', { message: 'Invalid due date' }),
  assignedTo: z
    .union([z.string().regex(objectIdRegex, 'Invalid assignee ID'), z.null(), z.literal('')])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      return val === '' || !val ? null : val;
    }),
});

const assignTaskSchema = z.object({
  assignedTo: z
    .union([z.string().regex(objectIdRegex, 'Invalid user ID'), z.null(), z.literal('')])
    .transform((val) => (!val || val === '' ? null : val)),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  assignTaskSchema,
};
