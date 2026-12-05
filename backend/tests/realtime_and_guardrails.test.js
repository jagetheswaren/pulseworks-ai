const http = require('http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const app = require('../src/app');
const User = require('../src/models/User');
const Message = require('../src/models/Message');
const { initSocketServer } = require('../src/sockets/socketServer');
const { setSocketIo } = require('../src/services/activityService');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);

const extractCookieHeader = (res) => {
  const setCookies = res.headers['set-cookie'] || [];
  return setCookies.map((c) => c.split(';')[0]).join('; ');
};

describe('Phase 2 Verification: RBAC, Upload/AI Guardrails & Two-User Socket.IO', () => {
  const createUserWithCookie = async ({ name, email, role = 'member', isPrimaryAdmin = false }) => {
    const user = await User.create({
      name,
      email,
      password: 'Password123',
      role,
      isPrimaryAdmin,
      isActive: true,
    });
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email,
      password: 'Password123',
    });
    return {
      user,
      agent,
      cookie: extractCookieHeader(loginRes),
    };
  };

  describe('Auth Session & Deep RBAC', () => {
    test('GET /api/v1/auth/session returns 200 authenticated:false without cookie, and true with cookie', async () => {
      const anon = await request(app).get('/api/v1/auth/session');
      expect(anon.status).toBe(200);
      expect(anon.body.data.authenticated).toBe(false);
      expect(anon.body.data.user).toBeNull();

      const { agent } = await createUserWithCookie({
        name: 'Session User',
        email: 'sess@test.com',
      });
      const authed = await agent.get('/api/v1/auth/session');
      expect(authed.status).toBe(200);
      expect(authed.body.data.authenticated).toBe(true);
      expect(authed.body.data.user.email).toBe('sess@test.com');
    });

    test('Member cannot access admin user routes, reassign tasks, or edit other members tasks', async () => {
      const { user: m1, agent: m1Agent } = await createUserWithCookie({
        name: 'Member One',
        email: 'member1@test.com',
      });
      const { user: m2, agent: m2Agent } = await createUserWithCookie({
        name: 'Member Two',
        email: 'member2@test.com',
      });

      const t1 = await m1Agent.post('/api/v1/tasks').send({
        title: 'Member One Private Task',
        description: 'Owned by member 1',
      });
      const taskId = t1.body.data.task._id;

      // Member 1 cannot assign task to Member 2
      const selfAssignOther = await m1Agent.post('/api/v1/tasks').send({
        title: 'Attempt cross-assign',
        assignedTo: String(m2._id),
      });
      expect(selfAssignOther.status).toBe(403);

      // Member 2 cannot view or update Member 1's task
      expect((await m2Agent.get(`/api/v1/tasks/${taskId}`)).status).toBe(403);
      expect((await m2Agent.patch(`/api/v1/tasks/${taskId}`).send({ status: 'completed' })).status).toBe(403);

      // Member cannot access admin user endpoints
      expect((await m2Agent.get(`/api/v1/users/${m1._id}`)).status).toBe(403);
      expect((await m2Agent.get(`/api/v1/users/${m1._id}/tasks`)).status).toBe(403);
      expect((await m2Agent.patch(`/api/v1/users/${m1._id}/role`).send({ role: 'admin' })).status).toBe(403);
      expect((await m2Agent.patch(`/api/v1/users/${m1._id}/status`).send({ isActive: false })).status).toBe(403);
    });
  });

  describe('Cloudinary & Multer Upload Guardrails', () => {
    test('Rejects >5MB file, spoofed magic bytes, unauthorized uploader, and returns 503 when unconfigured', async () => {
      const { agent: adminAgent } = await createUserWithCookie({
        name: 'Upload Admin',
        email: 'upadmin@test.com',
        role: 'admin',
      });
      const { agent: memberAgent } = await createUserWithCookie({
        name: 'Upload Member',
        email: 'upmember@test.com',
      });

      const taskRes = await adminAgent.post('/api/v1/tasks').send({
        title: 'Upload Guardrail Task',
        description: 'Testing upload validation',
      });
      const taskId = taskRes.body.data.task._id;

      // > 5 MB rejected with 400
      const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 100, 0x41);
      const sizeRes = await adminAgent
        .post(`/api/v1/uploads/task/${taskId}`)
        .attach('file', oversizedBuffer, { filename: 'huge.png', contentType: 'image/png' });
      expect(sizeRes.status).toBe(400);
      expect(sizeRes.body.message).toMatch(/5 MB/i);

      // Spoofed PNG magic bytes rejected with 400
      const spoofedRes = await adminAgent
        .post(`/api/v1/uploads/task/${taskId}`)
        .attach('file', Buffer.from('NOT_A_REAL_PNG'), { filename: 'fake.png', contentType: 'image/png' });
      expect(spoofedRes.status).toBe(400);
      expect(spoofedRes.body.message).toMatch(/signature/i);

      // Unauthorized member gets 403
      const unauthRes = await memberAgent
        .post(`/api/v1/uploads/task/${taskId}`)
        .attach('file', PNG_MAGIC, { filename: 'valid.png', contentType: 'image/png' });
      expect(unauthRes.status).toBe(403);

      // Valid PNG on unconfigured Cloudinary returns explicit 503
      const unconfRes = await adminAgent
        .post(`/api/v1/uploads/task/${taskId}`)
        .attach('file', PNG_MAGIC, { filename: 'valid.png', contentType: 'image/png' });
      expect(unconfRes.status).toBe(503);
      expect(unconfRes.body.message).toMatch(/Cloudinary/i);
    });
  });

  describe('Gemini AI & Ask Documents Guardrails', () => {
    test('Enforces task authorization, invalid IDs, missing PDF text, and unconfigured Gemini 503', async () => {
      const { agent: adminAgent } = await createUserWithCookie({
        name: 'AI Admin',
        email: 'aiadmin@test.com',
        role: 'admin',
      });
      const { agent: memberAgent } = await createUserWithCookie({
        name: 'AI Member',
        email: 'aimember@test.com',
      });

      const taskRes = await adminAgent.post('/api/v1/tasks').send({
        title: 'AI Guardrail Task',
        description: 'Prepare Q4 security compliance summary for review.',
      });
      const taskId = taskRes.body.data.task._id;

      // Invalid ID returns 400
      expect((await adminAgent.post('/api/v1/ai/tasks/not-an-id/summarize')).status).toBe(400);

      // Unauthorized member gets 403
      expect((await memberAgent.post(`/api/v1/ai/tasks/${taskId}/summarize`)).status).toBe(403);
      expect(
        (
          await memberAgent
            .post(`/api/v1/ai/tasks/${taskId}/ask-documents`)
            .send({ question: 'What is in the document?' })
        ).status
      ).toBe(403);

      // Ask documents without extractable PDF text returns 400
      const noDocsRes = await adminAgent
        .post(`/api/v1/ai/tasks/${taskId}/ask-documents`)
        .send({ question: 'What is the main conclusion?' });
      expect(noDocsRes.status).toBe(400);
      expect(noDocsRes.body.message).toMatch(/extractable text/i);

      // Summarize with unconfigured GEMINI_API_KEY returns explicit 503
      const sumRes = await adminAgent.post(`/api/v1/ai/tasks/${taskId}/summarize`);
      expect(sumRes.status).toBe(503);
      expect(sumRes.body.message).toMatch(/GEMINI_API_KEY/i);
    });
  });

  describe('Two-User Socket.IO Real-Time Communication', () => {
    let httpServer;
    let ioServer;
    let baseUrl;

    beforeEach(async () => {
      httpServer = http.createServer(app);
      ioServer = initSocketServer(httpServer);
      await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
      const { port } = httpServer.address();
      baseUrl = `http://127.0.0.1:${port}`;
    });

    afterEach(async () => {
      setSocketIo(null);
      if (ioServer) {
        await new Promise((resolve) => ioServer.close(resolve));
      } else if (httpServer) {
        await new Promise((resolve) => httpServer.close(resolve));
      }
    });

    test('Rejects unauthenticated sockets and verifies two-user presence, messaging, typing, read receipts, and notifications', async () => {
      // Unauthenticated socket rejected
      await expect(
        new Promise((resolve, reject) => {
          const anon = ioClient(baseUrl, { transports: ['websocket'], reconnection: false });
          anon.on('connect', () => {
            anon.disconnect();
            reject(new Error('Unauthenticated socket should not connect'));
          });
          anon.on('connect_error', (err) => {
            anon.disconnect();
            resolve(err);
          });
        })
      ).resolves.toBeInstanceOf(Error);

      const { user: admin, agent: adminAgent, cookie: adminCookie } = await createUserWithCookie({
        name: 'Socket Admin',
        email: 'sockadmin@test.com',
        role: 'admin',
      });
      const { user: member, cookie: memberCookie } = await createUserWithCookie({
        name: 'Socket Member',
        email: 'sockmember@test.com',
      });

      const sAdmin = ioClient(baseUrl, {
        extraHeaders: { Cookie: adminCookie },
        transports: ['websocket'],
        reconnection: false,
      });

      await new Promise((resolve) => sAdmin.on('connect', resolve));

      const onlineEventPromise = new Promise((resolve) => {
        sAdmin.once('user_online', resolve);
      });

      const sMember = ioClient(baseUrl, {
        extraHeaders: { Cookie: memberCookie },
        transports: ['websocket'],
        reconnection: false,
      });

      await new Promise((resolve) => sMember.on('connect', resolve));
      const onlinePayload = await onlineEventPromise;
      expect(onlinePayload.userId).toBe(String(member._id));

      // Typing indicator
      const typingPromise = new Promise((resolve) => sMember.once('user_typing', resolve));
      sAdmin.emit('typing', { to: String(member._id) });
      const typingEvt = await typingPromise;
      expect(typingEvt.from).toBe(String(admin._id));

      // Real-time private message + DB persistence
      const receivePromise = new Promise((resolve) => sMember.once('receive_message', resolve));
      const ack = await new Promise((resolve) => {
        sAdmin.emit('send_message', { to: String(member._id), content: 'Live socket hello!' }, resolve);
      });
      expect(ack.success).toBe(true);
      const receivedMsg = await receivePromise;
      expect(receivedMsg.content).toBe('Live socket hello!');

      const convId = Message.buildConversationId(admin._id, member._id);
      const dbMsgs = await Message.find({ conversationId: convId });
      expect(dbMsgs).toHaveLength(1);

      // Read receipt
      const readPromise = new Promise((resolve) => sAdmin.once('message_read', resolve));
      sMember.emit('message_read', { conversationId: convId });
      const readEvt = await readPromise;
      expect(readEvt.readBy).toBe(String(member._id));

      // Real-time task assignment notification + activity feed (and bystander isolation)
      const { cookie: bystanderCookie } = await createUserWithCookie({
        name: 'Bystander Member',
        email: 'bystander@test.com',
      });
      const sBystander = ioClient(baseUrl, {
        extraHeaders: { Cookie: bystanderCookie },
        transports: ['websocket'],
        reconnection: false,
      });
      await new Promise((resolve) => sBystander.on('connect', resolve));

      let bystanderLeak = false;
      sBystander.on('task_created', () => {
        bystanderLeak = true;
      });
      sBystander.on('activity_created', () => {
        bystanderLeak = true;
      });

      const notifPromise = new Promise((resolve) => sMember.once('new_notification', resolve));
      const activityPromise = new Promise((resolve) => sMember.once('activity_created', resolve));

      await adminAgent.post('/api/v1/tasks').send({
        title: 'Realtime Assigned Task',
        assignedTo: String(member._id),
      });

      const [notif, activity] = await Promise.all([notifPromise, activityPromise]);
      expect(notif.type).toBe('task_assigned');
      expect(activity.action).toBe('task_created');

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(bystanderLeak).toBe(false);

      const bystanderOffline = new Promise((resolve) => {
        sAdmin.once('user_offline', resolve);
      });
      sBystander.disconnect();
      await bystanderOffline;

      // Offline event for member
      const offlinePromise = new Promise((resolve) => sAdmin.once('user_offline', resolve));
      sMember.disconnect();
      const offlineEvt = await offlinePromise;
      expect(offlineEvt.userId).toBe(String(member._id));

      sAdmin.disconnect();
    });
  });
});
