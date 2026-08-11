"use strict";

const logger = require("../../utils/logger");
const NotificationFactory = require("./NotificationFactory");
const {
  createLogEntry,
  markLogSent,
  markLogFailed,
} = require("./notificationLogService");

const MAX_RETRIES = 3;
const RETRY_BASE_MS = 3000;

/**
 * Lightweight in-process queue with retry support.
 * Can be replaced with Bull/Redis without changing NotificationService callers.
 */
class NotificationQueue {
  static queue = [];
  static activeCount = 0;
  static CONCURRENCY = parseInt(process.env.SMS_CONCURRENCY || "20", 10);

  static enqueue(job) {
    NotificationQueue.queue.push(job);
    NotificationQueue.processNext();
  }

  static processNext() {
    if (
      NotificationQueue.activeCount >= NotificationQueue.CONCURRENCY ||
      NotificationQueue.queue.length === 0
    ) {
      return;
    }
    
    NotificationQueue.activeCount++;
    const job = NotificationQueue.queue.shift();

    NotificationQueue.processJob(job)
      .catch((err) => {
        logger.error(`NotificationQueue unhandled error: ${err.message}`);
      })
      .finally(() => {
        NotificationQueue.activeCount--;
        NotificationQueue.processNext();
      });
  }

  static async processJob(job, retryCount = 0) {
    const {
      channel,
      providerInstance,
      payload,
      subject,
      message,
      notificationType,
      createdBy,
    } = job;

    const recipient =
      channel === "SMS" ? payload.recipient : payload.recipient;

    let log = job.logEntry;
    if (!log) {
      log = await createLogEntry({
        channel,
        provider: providerInstance.name,
        recipient,
        subject,
        message,
        status: "PENDING",
        createdBy,
        notificationType,
      });
    }

    try {
      const result = await providerInstance.send(payload);

      if (result && result.success === false) {
        await markLogFailed(log, result.error || "Delivery failed", retryCount + 1, {
          requestPayload: result.requestPayload,
          responsePayload: result.responsePayload,
        });

        if (retryCount < MAX_RETRIES - 1) {
          const delay = RETRY_BASE_MS * (retryCount + 1);
          setTimeout(() => {
            NotificationQueue.processJob(
              { ...job, logEntry: log },
              retryCount + 1
            ).catch((err) => {
              logger.error(`NotificationQueue retry error: ${err.message}`);
            });
          }, delay);
          return;
        }

        await log.update({
          status: "FAILED",
          error: result.error || "Delivery failed",
          request_payload: result.requestPayload
            ? JSON.stringify(result.requestPayload)
            : null,
          response_payload: result.responsePayload
            ? String(result.responsePayload)
            : null,
        });
        return;
      }

      await markLogSent(log, result);
      if (channel === "SMS" && result.requestPayload?.to) {
        await log.update({ recipient: result.requestPayload.to });
      }
      return result;
    } catch (error) {
      const errMsg = error.message || String(error);
      logger.error(
        `NotificationQueue ${channel}/${providerInstance.name} failed (attempt ${retryCount + 1}): ${errMsg}`
      );

      if (retryCount < MAX_RETRIES - 1) {
        await markLogFailed(log, errMsg, retryCount + 1);
        const delay = RETRY_BASE_MS * (retryCount + 1);
        setTimeout(() => {
          NotificationQueue.processJob(
            { ...job, logEntry: log },
            retryCount + 1
          ).catch((err) => {
            logger.error(`NotificationQueue retry error: ${err.message}`);
          });
        }, delay);
        return;
      }

      await log.update({ status: "FAILED", error: errMsg });
      throw error;
    }
  }
}

module.exports = NotificationQueue;
