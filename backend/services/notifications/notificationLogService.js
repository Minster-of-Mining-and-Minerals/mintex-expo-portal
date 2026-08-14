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
    status: status || "PENDING",
    response: serializePayload(response),
    request_payload: serializePayload(requestPayload),
    response_payload: serializePayload(responsePayload),
    error: error || null,
    notification_type: notificationType || null,
    created_by: createdBy || null,
    sent_at: status === "SENT" || status === "SUBMITTED" ? new Date() : null,
    submitted_at: status === "SUBMITTED" ? new Date() : null,
    retry_count: 0,
  });
}

async function markLogSent(log, result = {}) {
  const providerResponse =
    result.providerResponse ?? result.response ?? result;
    
  let mergedRequestPayload = result.requestPayload ?? null;
  if (log.request_payload) {
    try {
      const existing = JSON.parse(log.request_payload);
      if (existing.metadata) {
        mergedRequestPayload = {
          ...(typeof mergedRequestPayload === 'object' && mergedRequestPayload !== null ? mergedRequestPayload : {}),
          metadata: existing.metadata
        };
      }
    } catch (e) {}
  }

  const updates = {
    status: log.channel === "SMS" ? "SUBMITTED" : "SENT",
    response: serializePayload(providerResponse),
    request_payload: serializePayload(mergedRequestPayload),
    response_payload: serializePayload(
      result.responsePayload ?? providerResponse
    ),
    sent_at: new Date(),
    submitted_at: new Date(),
    error: null,
  };

  if (result.providerMessageId) {
    updates.provider_message_id = String(result.providerMessageId);
  } else if (result.messageId) {
    updates.provider_message_id = String(result.messageId);
  }
  if (result.providerStatus) updates.provider_status = String(result.providerStatus);
  if (result.providerErrorCode) updates.provider_error_code = String(result.providerErrorCode);

  await log.update(updates);
}

async function markLogFailed(log, errorMessage, retryCount = 0, extras = {}) {
  const isFinalFailure = retryCount === 0 || retryCount === extras.maxRetries;
  const newStatus = isFinalFailure 
    ? (extras.permanent ? "REJECTED" : "FAILED")
    : "RETRYING";

  let mergedRequestPayload = extras.requestPayload ?? null;
  if (log.request_payload) {
    try {
      const existing = JSON.parse(log.request_payload);
      if (existing.metadata) {
        mergedRequestPayload = {
          ...(typeof mergedRequestPayload === 'object' && mergedRequestPayload !== null ? mergedRequestPayload : {}),
          metadata: existing.metadata
        };
      }
    } catch (e) {}
  }

  const updates = {
    status: newStatus,
    error: errorMessage,
    retry_count: retryCount,
    last_attempt_at: new Date(),
  };

  if (mergedRequestPayload !== null) {
    updates.request_payload = serializePayload(mergedRequestPayload);
  } else if (extras.requestPayload !== undefined) {
    updates.request_payload = serializePayload(extras.requestPayload);
  }
  if (extras.responsePayload !== undefined) {
    updates.response_payload = serializePayload(extras.responsePayload);
  }
  
  if (isFinalFailure) updates.failed_at = new Date();
  
  if (extras.messageId) updates.provider_message_id = String(extras.messageId);
  if (extras.providerErrorCode) updates.provider_error_code = String(extras.providerErrorCode);
  if (extras.providerErrorMessage) updates.provider_error_message = String(extras.providerErrorMessage);

  await log.update(updates);
}

module.exports = {
  createLogEntry,
  markLogSent,
  markLogFailed,
  serializePayload,
};
