const { Notification } = require("../models");
const { v4: uuidv4 } = require("uuid");
const { onlineUsers, getSocketIo } = require("./socketRegistry");

const sendNotification = async (recipients, title, message, _io, related = null) => {
  const io = _io || getSocketIo();
  const notifications = [];

  for (const recipient of recipients) {
    const newNotification = await Notification.create({
      notification_id: uuidv4(),
      recipient_id: recipient.id,
      recipient_type: recipient.type,
      title,
      message,
      related_entity_type: related?.type || null,
      related_entity_id: related?.id || null,
      is_read: false,
      created_at: new Date(),
    });

    const socketId = onlineUsers.get(recipient.id);
    if (socketId && io) {
      io.to(socketId).emit("notification", newNotification);
    }

    notifications.push(newNotification);
  }

  return notifications;
};

module.exports = { sendNotification };
