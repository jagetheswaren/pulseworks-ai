const express = require('express');
const {
  createTask,
  getTasks,
  getTaskStats,
  getAssignedTasks,
  getTaskById,
  updateTask,
  assignTask,
  deleteTask,
} = require('../controllers/taskController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createTaskSchema, updateTaskSchema, assignTaskSchema } = require('../validators/taskValidator');

const router = express.Router();

router.use(authenticateUser);

router.get('/stats', getTaskStats);
router.get('/assigned', getAssignedTasks);

router.post('/', validate(createTaskSchema), createTask);
router.get('/', getTasks);
router.get('/:id', getTaskById);
router.patch('/:id', validate(updateTaskSchema), updateTask);
router.delete('/:id', authorizeRole('admin'), deleteTask);
router.post('/:id/assign', authorizeRole('admin'), validate(assignTaskSchema), assignTask);

module.exports = router;
