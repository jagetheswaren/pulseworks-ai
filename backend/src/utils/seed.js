const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    console.error('Refusing to seed database in production without ALLOW_PRODUCTION_SEED=true.');
    process.exit(1);
  }

  await connectDB();

  const existingAdmin = await User.findOne({ email: 'admin@pulseworks.ai' });
  if (existingAdmin) {
    console.log('Seed data already exists. Skipping duplicate creation.');
    process.exit(0);
  }

  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@pulseworks.ai',
    password: 'Admin@1234',
    role: 'admin',
    isActive: true,
    isPrimaryAdmin: true,
  });

  const priya = await User.create({
    name: 'Priya Nair',
    email: 'priya@pulseworks.ai',
    password: 'Member@1234',
    role: 'member',
    isActive: true,
  });

  const rohan = await User.create({
    name: 'Rohan Kapoor',
    email: 'rohan@pulseworks.ai',
    password: 'Member@1234',
    role: 'member',
    isActive: true,
  });

  const maya = await User.create({
    name: 'Maya Verma',
    email: 'maya@pulseworks.ai',
    password: 'Member@1234',
    role: 'member',
    isActive: true,
  });

  const now = new Date();
  const addDays = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const tasks = await Task.create([
    {
      title: 'Prepare Q4 security audit report',
      description:
        'Compile RBAC middleware verification logs, cookie configuration audits, and rate limiting metrics for the Q4 enterprise security review. Highlight any pending endpoint hardening tasks.',
      status: 'in_progress',
      priority: 'high',
      dueDate: addDays(3),
      assignedTo: priya._id,
      createdBy: admin._id,
    },
    {
      title: 'Finalize onboarding checklist for engineering hires',
      description:
        'Review workspace setup steps, local MongoDB instructions, and code review guidelines for new team members joining next Monday.',
      status: 'pending',
      priority: 'medium',
      dueDate: addDays(5),
      assignedTo: rohan._id,
      createdBy: admin._id,
    },
    {
      title: 'Configure Cloudinary attachment retention rules',
      description:
        'Verify automatic cleanup when tasks or attachments are deleted and validate 5 MB upload limits across PNG, JPG, and PDF formats.',
      status: 'completed',
      priority: 'medium',
      dueDate: addDays(-1),
      assignedTo: priya._id,
      createdBy: admin._id,
    },
    {
      title: 'Benchmark Socket.IO presence reconnection latency',
      description:
        'Measure reconnect timing when switching between mobile and desktop tabs and confirm private messages stay synced without duplicates.',
      status: 'pending',
      priority: 'low',
      dueDate: addDays(8),
      assignedTo: maya._id,
      createdBy: priya._id,
    },
    {
      title: 'Publish API v1 endpoint reference in README',
      description:
        'Document all authentication, task management, user administration, AI summary, and real-time socket events with example payloads.',
      status: 'in_progress',
      priority: 'high',
      dueDate: addDays(2),
      assignedTo: rohan._id,
      createdBy: admin._id,
    },
  ]);

  await Notification.create([
    {
      recipient: priya._id,
      sender: admin._id,
      title: 'New Task Assigned',
      message: `${admin.name} assigned "${tasks[0].title}" to you.`,
      type: 'task_assigned',
      relatedTask: tasks[0]._id,
    },
    {
      recipient: rohan._id,
      sender: admin._id,
      title: 'New Task Assigned',
      message: `${admin.name} assigned "${tasks[4].title}" to you.`,
      type: 'task_assigned',
      relatedTask: tasks[4]._id,
    },
  ]);

  await ActivityLog.create([
    {
      user: admin._id,
      action: 'task_created',
      description: `${admin.name} created task "${tasks[0].title}"`,
      entityType: 'task',
      entityId: tasks[0]._id,
    },
    {
      user: priya._id,
      action: 'task_completed',
      description: `${priya.name} marked "${tasks[2].title}" as completed`,
      entityType: 'task',
      entityId: tasks[2]._id,
    },
  ]);

  console.log('Seeded users and sample tasks successfully!');
  console.log('Demo Admin: admin@pulseworks.ai / Admin@1234');
  console.log('Demo Member: priya@pulseworks.ai / Member@1234');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
