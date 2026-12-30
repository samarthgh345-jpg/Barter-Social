const Notification = require('../models/Notification');

const createNotification = async ({
  io = null,
  recipient,
  actor = null,
  type,
  title,
  message,
  link = '/notifications',
  metadata = {},
}) => {
  if (!recipient) return null;

  const notification = await Notification.create({
    recipient,
    actor,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', {
      _id: notification._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      isRead: notification.isRead,
      metadata: notification.metadata,
      createdAt: notification.createdAt,
    });
  }

  return notification;
};

module.exports = { createNotification };
