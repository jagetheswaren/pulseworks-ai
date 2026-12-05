const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const env = require('../config/env');
const { COOKIE_NAME } = require('../middleware/authMiddleware');
const { setSocketIo } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');
const logger = require('../utils/logger');

const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const key = pair.slice(0, idx).trim();
      const val = decodeURIComponent(pair.slice(idx + 1).trim());
      cookies[key] = val;
    }
  });
  return cookies;
};

const onlineUsersMap = new Map(); // userId -> Set<socketId>

const getOnlineUserIds = () => Array.from(onlineUsersMap.keys());

const initSocketServer = (httpServer) => {
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || '');
      const token = cookies[COOKIE_NAME];

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);

      if (!user || !user.isActive) {
        return next(new Error('Unauthorized or inactive user'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = String(socket.user._id);

    socket.join(`user:${userId}`);
    socket.join('workspace');
    if (socket.user.role === 'admin') {
      socket.join('admins');
    }

    if (!onlineUsersMap.has(userId)) {
      onlineUsersMap.set(userId, new Set());
    }
    const userSockets = onlineUsersMap.get(userId);
    const wasOffline = userSockets.size === 0;
    userSockets.add(socket.id);

    socket.emit('online_users', getOnlineUserIds());
    if (wasOffline) {
      socket.broadcast.to('workspace').emit('user_online', { userId });
    }

    logger.info(`Socket connected for user ${socket.user.email}`, {
      action: 'socket_connect',
      userId,
    });

    socket.on('send_message', async (payload = {}, callback) => {
      try {
        const { to, content } = payload;
        const trimmed = typeof content === 'string' ? content.trim() : '';
        if (!to || !/^[a-fA-F0-9]{24}$/.test(String(to)) || !trimmed || trimmed.length > 2000) {
          if (typeof callback === 'function') callback({ success: false, message: 'Invalid message payload' });
          return;
        }

        const recipient = await User.findById(to);
        if (!recipient || !recipient.isActive) {
          if (typeof callback === 'function') callback({ success: false, message: 'Recipient not available' });
          return;
        }

        const conversationId = Message.buildConversationId(userId, recipient._id);
        const message = await Message.create({
          conversationId,
          sender: socket.user._id,
          receiver: recipient._id,
          content: trimmed,
        });

        const populated = await Message.findById(message._id)
          .populate('sender', 'name email avatar')
          .populate('receiver', 'name email avatar');

        io.to(`user:${recipient._id}`).emit('receive_message', populated);
        io.to(`user:${userId}`).emit('receive_message', populated);

        await createNotification({
          recipientId: recipient._id,
          senderId: socket.user._id,
          title: `New message from ${socket.user.name}`,
          message: trimmed.slice(0, 120),
          type: 'new_message',
        });

        if (typeof callback === 'function') {
          callback({ success: true, data: populated });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ success: false, message: err.message || 'Failed to send message' });
        }
      }
    });

    socket.on('typing', ({ to }) => {
      if (to) {
        io.to(`user:${to}`).emit('user_typing', { from: userId });
      }
    });

    socket.on('stop_typing', ({ to }) => {
      if (to) {
        io.to(`user:${to}`).emit('user_stop_typing', { from: userId });
      }
    });

    socket.on('message_read', async ({ conversationId }) => {
      if (!conversationId) return;
      const parts = String(conversationId).split('_');
      if (parts.length === 2 && parts.includes(userId)) {
        await Message.updateMany(
          { conversationId, receiver: socket.user._id, isRead: false },
          { isRead: true }
        );
        const peerId = parts[0] === userId ? parts[1] : parts[0];
        io.to(`user:${peerId}`).emit('message_read', { conversationId, readBy: userId });
      }
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsersMap.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsersMap.delete(userId);
          io.to('workspace').emit('user_offline', { userId });
        }
      }
    });
  });

  setSocketIo(io);
  return io;
};

module.exports = {
  initSocketServer,
  getOnlineUserIds,
};
