"use strict";

const { v4: uuidv4 } = require("uuid");
const axios = require("axios");
const NotificationProvider = require("../NotificationProvider");
const logger = require("../../../utils/logger");
const {
  formatPhoneNumber,
  validatePhoneNumber,
  validateSmsMessage,
} = require("../utils/formatPhoneNumber");
const { classifySmsNetworkError } = require("../smsGatewayHealth");

const SMS_TIMEOUT_MS = parseInt(process.env.SMS_TIMEOUT_MS || "15000", 10);

class SmsProvider extends NotificationProvider {
  get name() {
    return "SMS_GATEWAY";
  }

  getConfig() {
    return {
      baseUrl: process.env.SMS_BASE_URL,
      username: process.env.SMS_USERNAME,
      password: process.env.SMS_PASSWORD,
      from: process.env.SMS_FROM,
    };
  }

  assertConfigured() {
    const cfg = this.getConfig();
    if (!cfg.baseUrl || !cfg.username || !cfg.password || !cfg.from) {
      throw new Error(
        "SMS gateway is not configured. Set SMS_BASE_URL, SMS_USERNAME, SMS_PASSWORD, and SMS_FROM."
      );
    }
    return cfg;
  }

  buildRequestPayload(cfg, phone, message) {
    return {
      username: cfg.username,
      password: "***",
      to: phone,
      from: cfg.from,
      text: message,
    };
  }

  interpretGatewayBody(statusCode, body) {
    const text = body == null ? "" : String(body).trim();
    if (statusCode >= 400) {
      return { ok: false, error: `Gateway HTTP ${statusCode}: ${text || "error"}` };
    }
    if (!text) {
      return { ok: true };
    }
    const lower = text.toLowerCase();
    if (
      (lower.includes("error") || lower.includes("fail")) &&
      !lower.includes("success") &&
      !lower.includes("ok") &&
      !lower.includes("accepted")
    ) {
      return { ok: false, error: text };
    }
    return { ok: true };
  }

  /**
   * @param {import('../types').NotificationPayload} payload
   */
  async send(payload) {
    const cfg = this.assertConfigured();

    let phone;
    try {
      phone = formatPhoneNumber(payload.recipient);
      logger.info(`SmsProvider: formatted phone ${phone}`);
      validatePhoneNumber(phone);
      validateSmsMessage(payload.message);
    } catch (validationError) {
      return {
        success: false,
        provider: "SMS_GATEWAY",
        error: validationError.message,
      };
    }

    const message = String(payload.message);
    const requestPayload = this.buildRequestPayload(cfg, phone, message);
    const messageId = uuidv4();

    logger.info(
      `SmsProvider: sending to ${phone} via ${cfg.baseUrl} (messageId=${messageId})`
    );

    try {
      const response = await axios.get(cfg.baseUrl, {
        params: {
          username: cfg.username,
          password: cfg.password,
          to: phone,
          from: cfg.from,
          text: message,
        },
        timeout: SMS_TIMEOUT_MS,
        responseType: "text",
        transformResponse: [(data) => data],
        validateStatus: () => true,
        headers: {
          Accept: "text/plain, */*",
        },
      });

      const responsePayload =
        response.data == null ? "" : String(response.data);
      logger.info(
        `SmsProvider: gateway response [${response.status}] ${responsePayload.slice(0, 200)}`
      );

      const interpretation = this.interpretGatewayBody(
        response.status,
        responsePayload
      );

      if (!interpretation.ok) {
        return {
          success: false,
          provider: "SMS_GATEWAY",
          error: interpretation.error,
          messageId,
          requestPayload,
          responsePayload,
        };
      }

      return {
        success: true,
        provider: "SMS_GATEWAY",
        response: responsePayload,
        providerResponse: responsePayload,
        messageId,
        requestPayload,
        responsePayload,
      };
    } catch (error) {
      const classified = classifySmsNetworkError(error, SMS_TIMEOUT_MS);
      logger.error(`SmsProvider: [${classified.type}] ${classified.message}`);

      return {
        success: false,
        provider: "SMS_GATEWAY",
        error: classified.message,
        errorType: classified.type,
        messageId,
        requestPayload,
      };
    }
  }
}

module.exports = SmsProvider;
