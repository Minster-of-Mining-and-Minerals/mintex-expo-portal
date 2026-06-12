"use strict";

/**
 * DISABLED — not registered in NotificationFactory.
 * Retained for future extensibility. Active provider: SmsProvider (SMS_GATEWAY).
 */

const SmsProvider = require("./SmsProvider");
const logger = require("../../../utils/logger");

/**
 * Infobip SMS provider — placeholder for future API integration.
 */
class InfobipProvider extends SmsProvider {
  get name() {
    return "INFOBIP";
  }

  constructor() {
    super();
    this.baseUrl = process.env.INFOBIP_BASE_URL;
    this.apiKey = process.env.INFOBIP_API_KEY;
    this.sender = process.env.INFOBIP_SENDER;
  }

  async send(payload) {
    if (!this.baseUrl || !this.apiKey) {
      throw new Error(
        "Infobip is not configured. Set INFOBIP_BASE_URL and INFOBIP_API_KEY."
      );
    }

    logger.warn(
      `InfobipProvider placeholder: would send to ${payload.recipient}`
    );

    return {
      success: true,
      providerResponse: {
        placeholder: true,
        provider: "INFOBIP",
        to: payload.recipient,
        sender: this.sender || null,
      },
    };
  }
}

module.exports = InfobipProvider;
