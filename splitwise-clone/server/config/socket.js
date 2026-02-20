const jwt = require('jsonwebtoken');
const User = require('../models/User');

const onlineUsers = new Map(); // userId -> socketId

const initSocket = (io) => {
  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);

    console.log(`🔌 User connected: ${socket.user.name} (${socket.id})`);

    // Broadcast online status
    io.emit('user:online', { userId });

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Join group rooms
    socket.on('group:join', (groupId) => {
      socket.join(`group:${groupId}`);
      console.log(`User ${socket.user.name} joined group room: ${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    // Typing indicators
    socket.on('typing:start', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('typing:start', {
        userId,
        userName: socket.user.name,
      });
    });

    socket.on('typing:stop', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('typing:stop', { userId });
    });

    // Chat messages
    socket.on('message:send', async ({ groupId, message }) => {
      // Message is saved via REST API, this just broadcasts
      io.to(`group:${groupId}`).emit('message:new', message);
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('user:offline', { userId });
      console.log(`🔌 User disconnected: ${socket.user.name}`);
    });
  });
};

const getOnlineUsers = () => onlineUsers;

const sendToUser = (io, userId, event, data) => {
  const socketId = onlineUsers.get(userId.toString());
  if (socketId) {
    io.to(socketId).emit(event, data);
  }
};

module.exports = { initSocket, getOnlineUsers, sendToUser };
