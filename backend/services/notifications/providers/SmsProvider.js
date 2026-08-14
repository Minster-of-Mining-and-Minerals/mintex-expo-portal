"use strict";

const { v4: uuidv4 } = require("uuid");
const axios = require("axios");
const http = require("http");
const https = require("https");
const NotificationProvider = require("../NotificationProvider");
const logger = require("../../../utils/logger");
const {
  formatPhoneNumber,
  validatePhoneNumber,
  validateSmsMessage,
  containsUnicode,
} = require("../utils/formatPhoneNumber");
const { classifySmsNetworkError } = require("../smsGatewayHealth");

const SMS_TIMEOUT_MS = parseInt(process.env.SMS_TIMEOUT_MS || "15000", 10);

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 50 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 50 });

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

  buildGatewayParams(cfg, phone, message) {
    const params = {
      username: cfg.username,
      password: cfg.password,
      to: phone,
      from: cfg.from,
      text: message,
    };

    if (containsUnicode(message)) {
      params.coding = 2;
      params.charset = "UTF-8";
    }

    return params;
  }

  buildRequestPayload(cfg, phone, message) {
    const params = this.buildGatewayParams(cfg, phone, message);
    return {
      username: params.username,
      password: "***",
      to: params.to,
      from: params.from,
      text: params.text,
      ...(params.coding != null ? { coding: params.coding } : {}),
      ...(params.charset ? { charset: params.charset } : {}),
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
    const gatewayParams = this.buildGatewayParams(cfg, phone, message);
    const requestPayload = this.buildRequestPayload(cfg, phone, message);
    const messageId = uuidv4();
    const encoding = gatewayParams.coding === 2 ? "UCS-2" : "GSM-7";

    logger.info(
      `SmsProvider: sending to ${phone} via ${cfg.baseUrl} (messageId=${messageId}, encoding=${encoding})`
    );

    try {
      const response = await axios.get(cfg.baseUrl, {
        params: gatewayParams,
        timeout: SMS_TIMEOUT_MS,
        responseType: "text",
        transformResponse: [(data) => data],
        validateStatus: () => true,
        httpAgent,
        httpsAgent,
        headers: {
          Accept: "text/plain, */*",
        },
      });

      const responsePayload =
        response.data == null ? "" : String(response.data);
      logger.info(
        `SmsProvider: gateway response [${response.status}] ${responsePayload.slice(0, 200)}`
      );

      let providerMessageId = null;
      const match = responsePayload.match(/(?:id|msgid|transactionid|transaction|ref)\s*[:=]\s*([a-zA-Z0-9_-]+)/i);
      if (match) {
        providerMessageId = match[1];
      } else if (!responsePayload.toLowerCase().includes('error') && responsePayload.trim().match(/^[a-zA-Z0-9_-]+$/)) {
        providerMessageId = responsePayload.trim();
      }

      const interpretation = this.interpretGatewayBody(
        response.status,
        responsePayload
      );

      if (!interpretation.ok) {
        const isRateLimit = response.status === 429;
        const retryAfter = isRateLimit ? parseInt(response.headers['retry-after'], 10) : null;
        const isPermanent = response.status >= 400 && response.status < 500 && !isRateLimit && response.status !== 408;

        return {
          success: false,
          provider: "SMS_GATEWAY",
          error: interpretation.error,
          messageId,
          providerMessageId,
          requestPayload,
          responsePayload,
          permanent: isPermanent,
          retryAfter: Number.isNaN(retryAfter) ? null : retryAfter,
          statusCode: response.status,
          providerErrorCode: String(response.status)
        };
      }

      return {
        success: true,
        provider: "SMS_GATEWAY",
        response: responsePayload,
        providerResponse: responsePayload,
        messageId,
        providerMessageId,
        requestPayload,
        responsePayload,
        statusCode: response.status,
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
        permanent: false, // Network errors are usually transient
      };
    }
  }
}

module.exports = SmsProvider;
