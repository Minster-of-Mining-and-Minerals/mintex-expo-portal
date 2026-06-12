"use strict";

const { v4: uuidv4 } = require("uuid");
const { NotificationLog } = require("../../models");

function serializePayload(value) {
  if (value == null) return null;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

async function createLogEntry({
  channel,
  provider,
  recipient,
  subject,
  message,
  status,
  response,
  requestPayload,
  responsePayload,
  error,
  createdBy,
  notificationType,
}) {
  return NotificationLog.create({
    log_id: uuidv4(),
    channel,
    provider,
    recipient,
    subject: subject || null,
    message,
    status,
    response: serializePayload(response),
    request_payload: serializePayload(requestPayload),
    response_payload: serializePayload(responsePayload),
    error: error || null,
    notification_type: notificationType || null,
    created_by: createdBy || null,
    sent_at: status === "SENT" ? new Date() : null,
  });
}

async function markLogSent(log, result = {}) {
  const providerResponse =
    result.providerResponse ?? result.response ?? result;
  await log.update({
    status: "SENT",
    response: serializePayload(providerResponse),
    request_payload: serializePayload(result.requestPayload ?? null),
    response_payload: serializePayload(
      result.responsePayload ?? providerResponse
    ),
    sent_at: new Date(),
    error: null,
  });
}

async function markLogFailed(log, errorMessage, retryCount = 0, extras = {}) {
  await log.update({
    status: retryCount > 0 ? "RETRYING" : "FAILED",
    error: errorMessage,
    request_payload: serializePayload(extras.requestPayload ?? null),
    response_payload: serializePayload(extras.responsePayload ?? null),
  });
}

module.exports = {
  createLogEntry,
  markLogSent,
  markLogFailed,
  serializePayload,
};
