"use strict";

/**
 * DISABLED — not registered in NotificationFactory.
 * Retained for future extensibility. Active provider: SmsProvider (SMS_GATEWAY).
 */

const SmsProvider = require("./SmsProvider");
const logger = require("../../../utils/logger");

/**
 * Ethio Telecom SMS gateway — placeholder for future API integration.
 */
class EthioTelecomProvider extends SmsProvider {
  get name() {
    return "ETHIO_TELECOM";
  }

  constructor() {
    super();
    this.apiUrl = process.env.ETHIO_TELECOM_SMS_API_URL;
    this.apiKey = process.env.ETHIO_TELECOM_SMS_API_KEY;
    this.senderId = process.env.ETHIO_TELECOM_SMS_SENDER_ID;
  }

  async send(payload) {
    if (!this.apiUrl || !this.apiKey) {
      throw new Error(
        "Ethio Telecom SMS is not configured. Set ETHIO_TELECOM_SMS_API_URL and ETHIO_TELECOM_SMS_API_KEY."
      );
    }

    logger.warn(
      `EthioTelecomProvider placeholder: would send to ${payload.recipient}`
    );

    return {
      success: true,
      providerResponse: {
        placeholder: true,
        provider: "ETHIO_TELECOM",
        to: payload.recipient,
        senderId: this.senderId || null,
      },
    };
  }
}

module.exports = EthioTelecomProvider;
