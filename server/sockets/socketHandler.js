const Conversation = require('../models/Conversation');
const User = require('../models/User');
const env = require('../config/env');
const { verifyToken } = require('../utils/tokens');

const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = decodeURIComponent(pair.slice(idx + 1).trim());
      cookies[key] = val;
    }
  });
  return cookies;
};

const setupSocketIO = (io) => {
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;
      if (!token && socket.handshake.headers?.authorization?.startsWith('Bearer ')) {
        token = socket.handshake.headers.authorization.split(' ')[1];
      }
      if (!token && socket.handshake.headers?.cookie) {
        const cookies = parseCookies(socket.handshake.headers.cookie);
        token = cookies[env.cookieName];
      }

      if (!token) {
        return next(new Error('Authentication required for real-time connection.'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('_id name role isSuspended');
      if (!user || user.isSuspended) {
        return next(new Error('Unauthorized or suspended user.'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      next();
    } catch (err) {
      next(new Error('Invalid authentication token.'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    socket.on('conversation:join', async (conversationId, callback) => {
      try {
        if (!conversationId) {
          if (callback) callback({ ok: false, error: 'Missing conversationId' });
          return;
        }
        const conversation = await Conversation.findById(conversationId).select('participants');
        if (!conversation) {
          if (callback) callback({ ok: false, error: 'Conversation not found' });
          return;
        }
        const isParticipant = conversation.participants.some(
          (p) => p.toString() === socket.user.id
        );
        if (!isParticipant) {
          if (callback) callback({ ok: false, error: 'Unauthorized' });
          return;
        }
        socket.join(`conversation:${conversationId}`);
        if (callback) callback({ ok: true });
      } catch (err) {
        if (callback) callback({ ok: false, error: 'Failed to join conversation' });
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('typing:start', (conversationId) => {
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:update', {
          conversationId,
          userId: socket.user.id,
          name: socket.user.name,
          isTyping: true,
        });
      }
    });

    socket.on('typing:stop', (conversationId) => {
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:update', {
          conversationId,
          userId: socket.user.id,
          name: socket.user.name,
          isTyping: false,
        });
      }
    });
  });
};

module.exports = setupSocketIO;
