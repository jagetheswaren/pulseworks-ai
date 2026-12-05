const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

describe('PulseWorks AI Backend API - Auth, RBAC, Tasks, and Security', () => {
  const createAdminAndAgent = async () => {
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123',
      role: 'admin',
      isPrimaryAdmin: true,
    });

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/login').send({
      email: 'admin@test.com',
      password: 'Password123',
    });

    return { admin, agent };
  };

  const createMemberAndAgent = async (email = 'member@test.com', name = 'Member User') => {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return { user: res.body.data.user, agent };
  };

  describe('Health & Auth', () => {
    test('GET /api/v1/health returns system status and banner', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.systemBanner).toBeDefined();
    });

    test('POST /api/v1/auth/register creates member with HttpOnly cookie and ignores role escalation', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: 'Alice Member',
        email: 'alice@test.com',
        password: 'Password123',
        role: 'admin', // Attempted escalation must be ignored
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('member');
      expect(res.body.data.user.password).toBeUndefined();
      const cookies = res.headers['set-cookie'] || [];
      expect(cookies.some((c) => c.includes('pw_token=') && c.includes('HttpOnly'))).toBe(true);
    });

    test('POST /api/v1/auth/login returns identical generic error for wrong email or password', async () => {
      await createMemberAndAgent('bob@test.com', 'Bob');

      const wrongEmail = await request(app).post('/api/v1/auth/login').send({
        email: 'nobody@test.com',
        password: 'Password123',
      });
      const wrongPass = await request(app).post('/api/v1/auth/login').send({
        email: 'bob@test.com',
        password: 'WrongPassword1',
      });

      expect(wrongEmail.status).toBe(401);
      expect(wrongPass.status).toBe(401);
      expect(wrongEmail.body.message).toBe('Invalid email or password');
      expect(wrongPass.body.message).toBe('Invalid email or password');
    });

    test('Protected routes return 401 without cookie', async () => {
      const res = await request(app).get('/api/v1/tasks');
      expect(res.status).toBe(401);
    });

    test('Deactivated users cannot log in', async () => {
      const { agent: adminAgent } = await createAdminAndAgent();
      const { user: member } = await createMemberAndAgent('inactive@test.com', 'Inactive User');

      await adminAgent.patch(`/api/v1/users/${member._id}/status`).send({ isActive: false });

      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'inactive@test.com',
        password: 'Password123',
      });

      expect(loginRes.status).toBe(403);
    });
  });

  describe('RBAC & Task CRUD', () => {
    test('Member receives 403 on Admin-only routes (users, delete task, assign task)', async () => {
      const { agent: adminAgent } = await createAdminAndAgent();
      const { agent: memberAgent } = await createMemberAndAgent('m1@test.com', 'M1');

      const usersRes = await memberAgent.get('/api/v1/users');
      expect(usersRes.status).toBe(403);

      const taskRes = await adminAgent.post('/api/v1/tasks').send({
        title: 'Admin Controlled Task',
        description: 'Testing RBAC boundaries',
        status: 'pending',
        priority: 'high',
      });
      const taskId = taskRes.body.data.task._id;

      const delRes = await memberAgent.delete(`/api/v1/tasks/${taskId}`);
      expect(delRes.status).toBe(403);

      const assignRes = await memberAgent.post(`/api/v1/tasks/${taskId}/assign`).send({
        assignedTo: null,
      });
      expect(assignRes.status).toBe(403);

      // Member also cannot view an unassigned task created by admin
      const viewRes = await memberAgent.get(`/api/v1/tasks/${taskId}`);
      expect(viewRes.status).toBe(403);
    });

    test('Admin can assign task, Member can view and update status, search/filter/sort work', async () => {
      const { agent: adminAgent } = await createAdminAndAgent();
      const { user: member, agent: memberAgent } = await createMemberAndAgent('m2@test.com', 'M2');

      const t1 = await adminAgent.post('/api/v1/tasks').send({
        title: 'Alpha Security Review',
        description: 'Review auth middleware',
        status: 'pending',
        priority: 'high',
      });
      await adminAgent.post('/api/v1/tasks').send({
        title: 'Beta Docs Update',
        description: 'Update README',
        status: 'completed',
        priority: 'low',
      });

      const taskId = t1.body.data.task._id;

      const assignRes = await adminAgent.post(`/api/v1/tasks/${taskId}/assign`).send({
        assignedTo: member._id,
      });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.task.assignedTo._id).toBe(member._id);

      // Member sees only assigned task
      const memberTasks = await memberAgent.get('/api/v1/tasks');
      expect(memberTasks.status).toBe(200);
      expect(memberTasks.body.data.tasks).toHaveLength(1);
      expect(memberTasks.body.data.tasks[0].title).toBe('Alpha Security Review');

      // Member updates status
      const updateRes = await memberAgent.patch(`/api/v1/tasks/${taskId}`).send({
        status: 'in_progress',
      });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.task.status).toBe('in_progress');

      // Admin searches and filters
      const searchRes = await adminAgent.get('/api/v1/tasks?search=Alpha&status=in_progress');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.tasks).toHaveLength(1);

      // Admin stats
      const statsRes = await adminAgent.get('/api/v1/tasks/stats');
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.stats.total).toBe(2);
      expect(statsRes.body.data.stats.in_progress).toBe(1);
      expect(statsRes.body.data.stats.completed).toBe(1);

      // Admin deletes task
      const delRes = await adminAgent.delete(`/api/v1/tasks/${taskId}`);
      expect(delRes.status).toBe(200);
    });

    test('Zod validation rejects invalid task titles (< 3 chars)', async () => {
      const { agent: memberAgent } = await createMemberAndAgent('val@test.com', 'Val');
      const res = await memberAgent.post('/api/v1/tasks').send({
        title: 'ab',
        status: 'pending',
        priority: 'medium',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/3-120/);
    });
  });

  describe('Uploads & Chat Isolation', () => {
    test('Upload rejects unsupported file types', async () => {
      const { agent: adminAgent } = await createAdminAndAgent();
      const taskRes = await adminAgent.post('/api/v1/tasks').send({
        title: 'Upload Validation Task',
      });
      const taskId = taskRes.body.data.task._id;

      const uploadRes = await adminAgent
        .post(`/api/v1/uploads/task/${taskId}`)
        .attach('file', Buffer.from('not allowed script'), 'malware.exe');

      expect(uploadRes.status).toBe(400);
    });

    test('Non-participant receives 403 when reading private chat messages', async () => {
      const { user: u1 } = await createMemberAndAgent('u1@test.com', 'U1');
      const { user: u2 } = await createMemberAndAgent('u2@test.com', 'U2');
      const { agent: u3Agent } = await createMemberAndAgent('u3@test.com', 'U3');

      const convId = [u1._id, u2._id].sort().join('_');
      const res = await u3Agent.get(`/api/v1/chat/${convId}/messages`);
      expect(res.status).toBe(403);
    });
  });

  describe('User Management, Notifications & AI Guardrails', () => {
    test('Admin can change member role, primary admin cannot be demoted, and notifications work', async () => {
      const { admin, agent: adminAgent } = await createAdminAndAgent();
      const { user: member, agent: memberAgent } = await createMemberAndAgent('promo@test.com', 'Promo');

      // Primary admin cannot be demoted
      const demoteRes = await adminAgent
        .patch(`/api/v1/users/${admin._id}/role`)
        .send({ role: 'member' });
      expect(demoteRes.status).toBe(403);

      // Promote member to admin
      const promoRes = await adminAgent
        .patch(`/api/v1/users/${member._id}/role`)
        .send({ role: 'admin' });
      expect(promoRes.status).toBe(200);
      expect(promoRes.body.data.user.role).toBe('admin');

      // Member received notification and can mark all as read
      const notifRes = await memberAgent.get('/api/v1/notifications');
      expect(notifRes.status).toBe(200);
      expect(notifRes.body.data.unreadCount).toBe(1);

      const readAllRes = await memberAgent.patch('/api/v1/notifications/read-all');
      expect(readAllRes.status).toBe(200);

      const afterRead = await memberAgent.get('/api/v1/notifications');
      expect(afterRead.body.data.unreadCount).toBe(0);
    });

    test('AI summarization rejects empty task description with 400', async () => {
      const { agent: memberAgent } = await createMemberAndAgent('ai@test.com', 'AI Tester');
      const taskRes = await memberAgent.post('/api/v1/tasks').send({
        title: 'Task without description',
        description: '',
      });
      const taskId = taskRes.body.data.task._id;

      const aiRes = await memberAgent.post(`/api/v1/ai/tasks/${taskId}/summarize`);
      expect(aiRes.status).toBe(400);
    });
  });
});
