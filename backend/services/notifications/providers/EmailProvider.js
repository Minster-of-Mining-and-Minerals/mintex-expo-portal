"use strict";

const NotificationProvider = require("../NotificationProvider");
const { sendMail } = require("../../mailer/MailerService");

class EmailProvider extends NotificationProvider {
  get name() {
    return "SMTP";
  }

  /**
   * @param {import('../types').NotificationPayload} payload
   */
  async send(payload) {
    const to = payload.recipient;
    if (!to) {
      throw new Error("Email recipient is required.");
    }

    const info = await sendMail({
      to,
      subject: payload.subject || "Notification",
      text: payload.message,
      html: payload.html,
    });

    return { success: true, providerResponse: info };
  }
}

module.exports = EmailProvider;
