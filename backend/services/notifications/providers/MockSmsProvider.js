"use strict";

/**
 * DISABLED — not registered in NotificationFactory.
 * Retained for future extensibility. Active provider: SmsProvider (SMS_GATEWAY).
 */

const SmsProvider = require("./SmsProvider");
const logger = require("../../../utils/logger");

class MockSmsProvider extends SmsProvider {
  get name() {
    return "MOCK";
  }

  async send(payload) {
    const to = payload.recipient;
    const message = payload.message;

    const banner = [
      "",
      "SMS SENT",
      "",
      `To: ${to}`,
      `Message: ${message}`,
      "",
    ].join("\n");

    console.log(banner);
    logger.info(`MockSmsProvider: ${to} | ${message.slice(0, 80)}`);

    return {
      success: true,
      providerResponse: { mock: true, to, message },
    };
  }
}

module.exports = MockSmsProvider;
