const Message = require('../models/Message');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { getSocketIo } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const parseAndVerifyConversation = (conversationId, currentUserId) => {
  const parts = String(conversationId || '').split('_');
  if (parts.length !== 2 || !/^[a-fA-F0-9]{24}$/.test(parts[0]) || !/^[a-fA-F0-9]{24}$/.test(parts[1])) {
    throw new ApiError(400, 'Invalid conversation ID');
  }
  const me = String(currentUserId);
  if (parts[0] !== me && parts[1] !== me) {
    throw new ApiError(403, 'Access denied. You are not a participant in this conversation.');
  }
  const peerId = parts[0] === me ? parts[1] : parts[0];
  const normalizedId = Message.buildConversationId(me, peerId);
  return { conversationId: normalizedId, peerId };
};

const getConversations = asyncHandler(async (req, res) => {
  const me = String(req.user._id);
  const peers = await User.find({ _id: { $ne: req.user._id }, isActive: true })
    .select('name email role avatar')
    .sort({ name: 1 })
    .lean();

  const recentMessages = await Message.aggregate([
    {
      $match: {
        $or: [{ sender: req.user._id }, { receiver: req.user._id }],
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$conversationId',
        lastMessage: { $first: '$$ROOT' },
        unreadCount: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$receiver', req.user._id] }, { $eq: ['$isRead', false] }] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const msgMap = new Map(recentMessages.map((m) => [m._id, m]));

  const conversations = peers.map((peer) => {
    const convId = Message.buildConversationId(me, peer._id);
    const meta = msgMap.get(convId);
    return {
      conversationId: convId,
      peer,
      lastMessage: meta?.lastMessage || null,
      unreadCount: meta?.unreadCount || 0,
    };
  });

  conversations.sort((a, b) => {
    const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
    const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
    if (bTime !== aTime) return bTime - aTime;
    return a.peer.name.localeCompare(b.peer.name);
  });

  return sendSuccess(res, 200, 'Conversations retrieved', { conversations });
});

const getMessages = asyncHandler(async (req, res) => {
  const { conversationId, peerId } = parseAndVerifyConversation(
    req.params.conversationId,
    req.user._id
  );

  const peer = await User.findById(peerId).select('name email role avatar isActive');
  if (!peer) {
    throw new ApiError(404, 'Conversation participant not found');
  }

  await Message.updateMany(
    { conversationId, receiver: req.user._id, isRead: false },
    { isRead: true }
  );

  const messages = await Message.find({ conversationId })
    .populate('sender', 'name email avatar')
    .populate('receiver', 'name email avatar')
    .sort({ createdAt: 1 })
    .limit(200);

  return sendSuccess(res, 200, 'Messages retrieved', {
    conversationId,
    peer,
    messages,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, peerId } = parseAndVerifyConversation(
    req.params.conversationId,
    req.user._id
  );

  const peer = await User.findById(peerId);
  if (!peer || !peer.isActive) {
    throw new ApiError(404, 'Recipient not found or inactive');
  }

  const msg = await Message.create({
    conversationId,
    sender: req.user._id,
    receiver: peer._id,
    content: req.body.content,
  });

  const populated = await Message.findById(msg._id)
    .populate('sender', 'name email avatar')
    .populate('receiver', 'name email avatar');

  const io = getSocketIo();
  if (io) {
    io.to(`user:${peer._id}`).emit('receive_message', populated);
    io.to(`user:${req.user._id}`).emit('receive_message', populated);
  }

  await createNotification({
    recipientId: peer._id,
    senderId: req.user._id,
    title: `New message from ${req.user.name}`,
    message: req.body.content.slice(0, 120),
    type: 'new_message',
  });

  return sendSuccess(res, 201, 'Message sent', { message: populated });
});

module.exports = {
  getConversations,
  getMessages,
  sendMessage,
};
