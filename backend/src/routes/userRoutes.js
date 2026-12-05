const express = require('express');
const {
  listUsers,
  listDirectory,
  getUserById,
  updateUserRole,
  updateUserStatus,
  getUserTasks,
  updateMyProfile,
} = require('../controllers/userController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { updateRoleSchema, updateStatusSchema, updateProfileSchema } = require('../validators/userValidator');

const router = express.Router();

router.use(authenticateUser);

router.get('/directory', listDirectory);
router.patch('/me', validate(updateProfileSchema), updateMyProfile);

router.get('/', authorizeRole('admin'), listUsers);
router.get('/:id', getUserById);
router.patch('/:id/role', authorizeRole('admin'), validate(updateRoleSchema), updateUserRole);
router.patch('/:id/status', authorizeRole('admin'), validate(updateStatusSchema), updateUserStatus);
router.get('/:id/tasks', authorizeRole('admin'), getUserTasks);

module.exports = router;
