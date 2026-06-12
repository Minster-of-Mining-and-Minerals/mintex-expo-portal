"use strict";

const axios = require("axios");
const logger = require("../../utils/logger");

let smsGatewayAvailable = null;

function getGatewayOrigin() {
  const baseUrl = process.env.SMS_BASE_URL;
  if (!baseUrl) return null;
  try {
    return new URL(baseUrl).origin;
  } catch {
    return null;
  }
}

/**
 * Verify SMS gateway host is reachable at startup. Does not throw.
 * @returns {Promise<boolean>}
 */
async function checkSmsGatewayConnection() {
  const origin = getGatewayOrigin();

  if (!process.env.SMS_BASE_URL) {
    smsGatewayAvailable = false;
    logger.warn("SMS gateway: SMS_BASE_URL is not configured");
    return false;
  }

  if (!process.env.SMS_USERNAME || !process.env.SMS_PASSWORD || !process.env.SMS_FROM) {
    smsGatewayAvailable = false;
    logger.warn(
      "SMS gateway: SMS_USERNAME, SMS_PASSWORD, or SMS_FROM is not configured"
    );
    return false;
  }

  if (!origin) {
    smsGatewayAvailable = false;
    logger.warn("SMS gateway: invalid SMS_BASE_URL");
    return false;
  }

  try {
    await axios.get(origin, {
      timeout: parseInt(process.env.SMS_HEALTH_TIMEOUT_MS || "5000", 10),
      validateStatus: () => true,
    });
    smsGatewayAvailable = true;
    logger.info(`SMS gateway reachable at ${origin}`);
    return true;
  } catch (error) {
    smsGatewayAvailable = false;
    logger.warn(
      `SMS gateway unreachable at ${origin}: ${error.message}. SMS delivery will be marked unavailable.`
    );
    return false;
  }
}

function isSmsGatewayAvailable() {
  if (smsGatewayAvailable === null) {
    return Boolean(process.env.SMS_BASE_URL);
  }
  return smsGatewayAvailable;
}

function setSmsGatewayAvailable(value) {
  smsGatewayAvailable = Boolean(value);
}

module.exports = {
  checkSmsGatewayConnection,
  isSmsGatewayAvailable,
  setSmsGatewayAvailable,
  getGatewayOrigin,
};
