"use strict";

const NotificationService = require("../services/notifications/NotificationService");

/**
 * @deprecated Use NotificationService.send() directly.
 * Kept for backward compatibility during migration.
 */
const sendEmail = async (to, subject, text) => {
  await NotificationService.sendSync({
    type: "LEGACY_EMAIL",
    recipient: to,
    subject,
    message: text,
    queue: false,
  });
};

module.exports = { sendEmail };
