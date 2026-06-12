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

function classifySmsNetworkError(error, timeoutMs = 15000) {
  const code = error?.code;
  const baseUrl = process.env.SMS_BASE_URL || "SMS gateway";

  if (code === "ECONNABORTED") {
    return {
      type: "TIMEOUT",
      message: `SMS gateway did not respond within ${timeoutMs}ms (${baseUrl}). The server running this app cannot reach the gateway — connect via VPN or deploy the backend on the same network as ${baseUrl}.`,
    };
  }
  if (code === "ECONNREFUSED") {
    return {
      type: "REFUSED",
      message: `SMS gateway refused the connection (${baseUrl}). Verify the gateway service is running on port 13013.`,
    };
  }
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return {
      type: "DNS",
      message: `SMS gateway host could not be resolved (${baseUrl}). Check SMS_BASE_URL in environment configuration.`,
    };
  }
  if (code === "ETIMEDOUT" || code === "EHOSTUNREACH" || code === "ENETUNREACH") {
    return {
      type: "UNREACHABLE",
      message: `SMS gateway is unreachable (${baseUrl}). Your backend must be on the same network or VPN as the gateway (internal IP 10.32.141.16).`,
    };
  }

  return {
    type: "UNKNOWN",
    message: error?.message || "SMS gateway request failed",
  };
}

function isSmsConnectivityError(message) {
  if (!message) return false;
  const lower = String(message).toLowerCase();
  return (
    lower.includes("timeout") ||
    lower.includes("unreachable") ||
    lower.includes("refused") ||
    lower.includes("could not be resolved") ||
    lower.includes("did not respond") ||
    lower.includes("same network") ||
    lower.includes("vpn")
  );
}

module.exports = {
  checkSmsGatewayConnection,
  isSmsGatewayAvailable,
  setSmsGatewayAvailable,
  getGatewayOrigin,
  classifySmsNetworkError,
  isSmsConnectivityError,
};
