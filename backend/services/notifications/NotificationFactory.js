"use strict";

const SmsProvider = require("./providers/SmsProvider");

class NotificationFactory {
  static getEmailProvider(_emailProviderKey = "SMTP") {
    const EmailProvider = require("./providers/EmailProvider");
    return new EmailProvider();
  }

  /** Active SMS provider — internal HTTP gateway configured via environment. */
  static getSmsProvider(_smsProviderKey = "SMS_GATEWAY") {
    return new SmsProvider();
  }

  static getProvidersForMode(settings) {
    const mode = settings.notification_mode || "EMAIL_ONLY";
    const providers = [];

    const emailEnabled =
      settings.email_enabled !== false &&
      (mode === "EMAIL_ONLY" || mode === "EMAIL_SMS");
    const smsEnabled =
      settings.sms_enabled !== false &&
      (mode === "SMS_ONLY" || mode === "EMAIL_SMS");

    if (emailEnabled) {
      providers.push({
        channel: "EMAIL",
        provider: NotificationFactory.getEmailProvider(settings.email_provider),
      });
    }

    if (smsEnabled) {
      providers.push({
        channel: "SMS",
        provider: NotificationFactory.getSmsProvider(),
      });
    }

    return providers;
  }
}

module.exports = NotificationFactory;
