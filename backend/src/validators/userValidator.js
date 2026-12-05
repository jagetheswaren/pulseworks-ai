const { z } = require('zod');

const updateRoleSchema = z.object({
  role: z.enum(['admin', 'member'], {
    required_error: 'Role must be admin or member',
  }),
});

const updateStatusSchema = z.object({
  isActive: z.boolean({
    required_error: 'isActive boolean is required',
  }),
});

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters')
    .optional(),
  avatar: z.string().trim().max(500).optional(),
  notificationPrefs: z
    .object({
      taskAssigned: z.boolean().optional(),
      taskUpdated: z.boolean().optional(),
      newMessage: z.boolean().optional(),
    })
    .optional(),
});

module.exports = {
  updateRoleSchema,
  updateStatusSchema,
  updateProfileSchema,
};
