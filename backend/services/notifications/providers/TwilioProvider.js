"use strict";

/**
 * DISABLED — not registered in NotificationFactory.
 * Retained for future extensibility. Active provider: SmsProvider (SMS_GATEWAY).
 */

const SmsProvider = require("./SmsProvider");
const logger = require("../../../utils/logger");

/**
 * Twilio SMS provider — placeholder; wire real API when credentials are configured.
 */
class TwilioProvider extends SmsProvider {
  get name() {
    return "TWILIO";
  }

  constructor() {
    super();
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_FROM_NUMBER;
  }

  async send(payload) {
    if (!this.accountSid || !this.authToken || !this.fromNumber) {
      throw new Error(
        "Twilio is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER."
      );
    }

    // Placeholder — integrate twilio SDK when ready:
    // const client = require('twilio')(this.accountSid, this.authToken);
    // return client.messages.create({ body: payload.message, from: this.fromNumber, to: payload.recipient });

    logger.warn(
      `TwilioProvider placeholder: would send to ${payload.recipient} (credentials loaded)`
    );

    return {
      success: true,
      providerResponse: {
        placeholder: true,
        provider: "TWILIO",
        to: payload.recipient,
      },
    };
  }
}

module.exports = TwilioProvider;
