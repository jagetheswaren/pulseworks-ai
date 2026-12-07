const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

describe('Day 12: auth, dashboard, and analytics APIs', () => {
  const registerMember = async (email = 'day12-member@test.com') => {
    const agent = request.agent(app);
    const response = await agent.post('/api/v1/auth/register').send({
      name: 'Day 12 Member',
      email,
      password: 'Password123',
    });

    return { agent, response, user: response.body.data?.user };
  };

  const createAdminAgent = async () => {
    await User.create({
      name: 'Day 12 Admin',
      email: 'day12-admin@test.com',
      password: 'Password123',
      role: 'admin',
      isPrimaryAdmin: true,
    });

    const agent = request.agent(app);
    const response = await agent.post('/api/v1/auth/login').send({
      email: 'day12-admin@test.com',
      password: 'Password123',
    });

    return { agent, response };
  };

  describe('Register and login', () => {
    test('registers a member and does not expose the password', async () => {
      const { response } = await registerMember();

      expect(response.status).toBe(201);
      expect(response.body.data.user.role).toBe('member');
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.headers['set-cookie'].some((cookie) => cookie.includes('pw_token='))).toBe(true);
    });

    test('rejects invalid registration data', async () => {
      const response = await request(app).post('/api/v1/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });

      expect(response.status).toBe(400);
    });

    test('logs in a registered member', async () => {
      await registerMember('day12-login@test.com');

      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'day12-login@test.com',
        password: 'Password123',
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe('day12-login@test.com');
      expect(response.headers['set-cookie'].some((cookie) => cookie.includes('pw_token='))).toBe(true);
    });

    test('rejects invalid credentials and malformed login requests', async () => {
      const invalidCredentials = await request(app).post('/api/v1/auth/login').send({
        email: 'missing@test.com',
        password: 'Password123',
      });
      const malformedRequest = await request(app).post('/api/v1/auth/login').send({
        email: 'invalid',
        password: '',
      });

      expect(invalidCredentials.status).toBe(401);
      expect(invalidCredentials.body.message).toBe('Invalid email or password');
      expect(malformedRequest.status).toBe(400);
    });
  });

  describe('Dashboard API', () => {
    test('returns scoped task statistics and task list to an authenticated member', async () => {
      const { agent, response: registration } = await registerMember();
      expect(registration.status).toBe(201);

      await agent.post('/api/v1/tasks').send({
        title: 'Day 12 dashboard pending',
        status: 'pending',
        priority: 'high',
      });
      await agent.post('/api/v1/tasks').send({
        title: 'Day 12 dashboard complete',
        status: 'completed',
        priority: 'low',
      });

      const [stats, tasks] = await Promise.all([
        agent.get('/api/v1/tasks/stats'),
        agent.get('/api/v1/tasks'),
      ]);

      expect(stats.status).toBe(200);
      expect(stats.body.data.stats).toMatchObject({
        total: 2,
        pending: 1,
        completed: 1,
      });
      expect(tasks.status).toBe(200);
      expect(tasks.body.data.tasks).toHaveLength(2);
    });

    test('rejects dashboard requests without authentication', async () => {
      const response = await request(app).get('/api/v1/tasks/stats');

      expect(response.status).toBe(401);
    });
  });

  describe('Analytics API', () => {
    test('returns workspace status, priority, and member breakdowns to an admin', async () => {
      const { agent: adminAgent, response: login } = await createAdminAgent();
      expect(login.status).toBe(200);
      const { user: member } = await registerMember('day12-analytics-member@test.com');

      await adminAgent.post('/api/v1/tasks').send({
        title: 'Day 12 analytics pending',
        status: 'pending',
        priority: 'high',
        assignedTo: member._id,
      });
      await adminAgent.post('/api/v1/tasks').send({
        title: 'Day 12 analytics complete',
        status: 'completed',
        priority: 'low',
        assignedTo: member._id,
      });

      const response = await adminAgent.get('/api/v1/tasks/stats');

      expect(response.status).toBe(200);
      expect(response.body.data.stats).toMatchObject({
        total: 2,
        pending: 1,
        completed: 1,
        byPriority: { low: 1, medium: 0, high: 1 },
      });
      expect(response.body.data.stats.byMember).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            _id: member._id,
            total: 2,
            completed: 1,
            pending: 1,
          }),
        ])
      );
    });

    test('rejects analytics requests without authentication', async () => {
      const response = await request(app).get('/api/v1/tasks/stats');

      expect(response.status).toBe(401);
    });
  });
});
