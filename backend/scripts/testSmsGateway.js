"use strict";

/**
 * Automated SMS gateway tests (unit + optional live integration).
 *
 * Usage:
 *   npm run test:sms
 *   RUN_LIVE_SMS=1 TEST_SMS_PHONE=251912345678 npm run test:sms
 */

require("dotenv").config();

const axios = require("axios");
const {
  formatPhoneNumber,
  validatePhoneNumber,
  validateSmsMessage,
} = require("../services/notifications/utils/formatPhoneNumber");
const SmsProvider = require("../services/notifications/providers/SmsProvider");
const {
  checkSmsGatewayConnection,
  setSmsGatewayAvailable,
} = require("../services/notifications/smsGatewayHealth");

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed += 1;
    return;
  }
  console.error(`  ✗ ${label}`);
  failed += 1;
}

async function testPhoneFormatting() {
  console.log("\nPhone formatting");
  assert(formatPhoneNumber("0912345678") === "251912345678", "09XXXXXXXX → 2519XXXXXXXX");
  assert(formatPhoneNumber("+251912345678") === "251912345678", "+251… → 251…");
  assert(formatPhoneNumber("251912345678") === "251912345678", "251… unchanged");
  validatePhoneNumber("251912345678");
  assert(true, "valid Ethiopian mobile passes validation");

  try {
    formatPhoneNumber("12345");
    assert(false, "invalid short number should throw");
  } catch {
    assert(true, "invalid short number throws");
  }
}

async function testUnicodeMessage() {
  console.log("\nUnicode / Amharic message");
  const amharic = "ሰላም — SMS gateway test";
  const normalized = validateSmsMessage(amharic);
  assert(normalized === amharic, "Amharic message accepted");
  assert(amharic.length < 670, "Amharic within unicode limit");
}

async function testUnicodeGatewayParams() {
  console.log("\nUnicode gateway params (no network)");
  const provider = new SmsProvider();
  const cfg = {
    username: "user",
    password: "pass",
    from: "6384",
  };

  const gsmParams = provider.buildGatewayParams(cfg, "251912345678", "Hello");
  assert(gsmParams.coding == null, "GSM message omits coding");
  assert(gsmParams.charset == null, "GSM message omits charset");

  const unicodeParams = provider.buildGatewayParams(
    cfg,
    "251912345678",
    "ሰላም"
  );
  assert(unicodeParams.coding === 2, "Unicode message sets coding=2");
  assert(unicodeParams.charset === "UTF-8", "Unicode message sets charset=UTF-8");
}

async function testProviderValidation() {
  console.log("\nSmsProvider validation (no network)");
  const provider = new SmsProvider();
  setSmsGatewayAvailable(true);

  const invalidPhone = await provider.send({
    recipient: "invalid",
    message: "hello",
  });
  assert(invalidPhone.success === false, "invalid phone returns success: false");
  assert(Boolean(invalidPhone.error), "invalid phone includes error message");

  const emptyMessage = await provider.send({
    recipient: "0912345678",
    message: "   ",
  });
  assert(emptyMessage.success === false, "empty message returns success: false");
}

async function testTimeoutHandling() {
  console.log("\nTimeout handling");
  const provider = new SmsProvider();
  setSmsGatewayAvailable(true);

  const originalGet = axios.get;
  axios.get = async () => {
    const err = new Error("timeout");
    err.code = "ECONNABORTED";
    throw err;
  };

  try {
    const result = await provider.send({
      recipient: "0912345678",
      message: "timeout test",
    });
    assert(result.success === false, "timeout returns success: false");
    assert(
      String(result.error).toLowerCase().includes("timeout") || 
      String(result.error).toLowerCase().includes("did not respond") || 
      result.errorType === "TIMEOUT",
      "timeout error message mentions timeout"
    );
  } finally {
    axios.get = originalGet;
  }
}

async function testGatewayHealthCheck() {
  console.log("\nGateway health check");
  const reachable = await checkSmsGatewayConnection();
  assert(typeof reachable === "boolean", "health check returns boolean");
  console.log(`  → gateway reachable: ${reachable}`);
}

async function testLiveSend() {
  if (process.env.RUN_LIVE_SMS !== "1") {
    console.log("\nLive SMS send skipped (set RUN_LIVE_SMS=1 to enable)");
    return;
  }

  const phone = process.env.TEST_SMS_PHONE;
  if (!phone) {
    assert(false, "TEST_SMS_PHONE required for live send");
    return;
  }

  console.log("\nLive SMS send");
  setSmsGatewayAvailable(true);
  const provider = new SmsProvider();
  const result = await provider.send({
    recipient: phone,
    message: process.env.TEST_SMS_MESSAGE || "Test SMS from system",
  });

  assert(result.provider === "SMS_GATEWAY", "provider is SMS_GATEWAY");
  assert(result.messageId, "messageId generated");
  if (result.success) {
    assert(result.response != null || result.responsePayload != null, "gateway response captured");
    console.log(`  → response: ${String(result.response ?? result.responsePayload).slice(0, 120)}`);
  } else {
    console.log(`  → gateway error: ${result.error}`);
    assert(Boolean(result.error), "failure includes error");
  }
}

async function testNotificationLogEntry() {
  if (process.env.TEST_SMS_DB !== "1") {
    console.log("\nNotificationLog DB test skipped (set TEST_SMS_DB=1 to enable)");
    return;
  }

  console.log("\nNotificationLog entry (database)");
  const { sequelize } = require("../models");
  const NotificationService = require("../services/notifications/NotificationService");
  const { NotificationLog } = require("../models");

  await sequelize.authenticate();
  setSmsGatewayAvailable(true);

  const originalGet = axios.get;
  axios.get = async () => ({
    status: 200,
    data: "OK: queued",
  });

  try {
    await NotificationService.sendViaChannel("SMS", {
      type: "TEST_SMS_LOG",
      phone: "0912345678",
      message: "Log entry verification",
    });

    const log = await NotificationLog.findOne({
      where: { notification_type: "TEST_SMS_LOG" },
      order: [["created_at", "DESC"]],
    });

    assert(Boolean(log), "NotificationLog row created");
    assert(log.channel === "SMS", "log channel is SMS");
    assert(log.provider === "SMS_GATEWAY", "log provider is SMS_GATEWAY");
    assert(log.recipient === "251912345678", "log recipient is formatted phone");
    assert(log.status === "SENT", "log status is SENT");
    assert(Boolean(log.request_payload), "request_payload stored");
    assert(Boolean(log.response_payload), "response_payload stored");
  } finally {
    axios.get = originalGet;
  }
}

async function main() {
  console.log("SMS gateway test suite");

  await testPhoneFormatting();
  await testUnicodeMessage();
  await testUnicodeGatewayParams();
  await testProviderValidation();
  await testTimeoutHandling();
  await testGatewayHealthCheck();
  await testNotificationLogEntry();
  await testLiveSend();

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Test suite crashed:", err);
  process.exit(1);
});
