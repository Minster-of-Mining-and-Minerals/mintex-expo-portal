"use strict";

const NotificationFactory = require("./NotificationFactory");
const NotificationQueue = require("./NotificationQueue");
const { getNotificationSettings } = require("./notificationSettingsService");
const {
  createLogEntry,
  markLogSent,
  markLogFailed,
} = require("./notificationLogService");
const logger = require("../../utils/logger");

class NotificationService {
  /**
   * Send a notification through configured channel(s).
   *
   * @param {import('./types').NotificationSendInput} input
   * @returns {Promise<{ queued: boolean, results?: unknown[] }>}
   */
  static async send(input) {
    const settings = await getNotificationSettings();
    const channelProviders = NotificationFactory.getProvidersForMode(settings);

    if (channelProviders.length === 0) {
      logger.warn("NotificationService: no channels enabled");
      return { queued: false, results: [] };
    }

    const jobs = [];
    const useQueue = input.queue !== false;

    for (const { channel, provider } of channelProviders) {
      if (channel === "EMAIL") {
        if (!input.recipient) {
          logger.warn(`NotificationService: skipping EMAIL — no recipient (${input.type})`);
          continue;
        }
        jobs.push(
          NotificationService.buildJob({
            channel: "EMAIL",
            providerInstance: provider,
            recipient: input.recipient,
            subject: input.subject,
            message: input.message,
            html: input.html,
            metadata: input.metadata,
            notificationType: input.type,
            createdBy: input.createdBy,
          })
        );
      }

      if (channel === "SMS") {
        const phone = input.phone || input.metadata?.phone;
        if (!phone) {
          logger.warn(`NotificationService: skipping SMS — no phone (${input.type})`);
          continue;
        }
        jobs.push(
          NotificationService.buildJob({
            channel: "SMS",
            providerInstance: provider,
            recipient: phone,
            subject: input.subject,
            message: input.message,
            metadata: input.metadata,
            notificationType: input.type,
            createdBy: input.createdBy,
          })
        );
      }
    }

    if (jobs.length === 0) {
      return { queued: false, results: [] };
    }

    if (useQueue) {
      for (const job of jobs) {
        NotificationQueue.enqueue(job);
      }
      return { queued: true };
    }

    const results = [];
    for (const job of jobs) {
      results.push(await NotificationService.deliverSync(job));
    }
    return { queued: false, results };
  }

  static buildJob({
    channel,
    providerInstance,
    recipient,
    subject,
    message,
    html,
    metadata,
    notificationType,
    createdBy,
  }) {
    return {
      channel,
      providerInstance,
      subject,
      message,
      notificationType,
      createdBy,
      payload: {
        recipient,
        subject,
        message,
        html,
        metadata: metadata || {},
      },
    };
  }

  static async deliverSync(job, options = {}) {
    const throwOnFailure = options.throwOnFailure !== false;
    const log = await createLogEntry({
      channel: job.channel,
      provider: job.providerInstance.name,
      recipient: job.payload.recipient,
      subject: job.subject,
      message: job.message,
      status: "PENDING",
      createdBy: job.createdBy,
      notificationType: job.notificationType,
    });

    try {
      const result = await job.providerInstance.send(job.payload);

      if (result && result.success === false) {
        await markLogFailed(log, result.error || "SMS delivery failed", 0, {
          requestPayload: result.requestPayload,
          responsePayload: result.responsePayload,
        });
        if (!throwOnFailure) {
          return result;
        }
        throw new Error(result.error || "Notification delivery failed");
      }

    await markLogSent(log, result);
    if (job.channel === "SMS" && result.requestPayload?.to) {
      await log.update({ recipient: result.requestPayload.to });
    }
    return result;
    } catch (error) {
      await markLogFailed(log, error.message);
      if (!throwOnFailure) {
        return {
          success: false,
          error: error.message,
          provider: job.providerInstance.name,
        };
      }
      throw error;
    }
  }

  /**
   * Send immediately (no queue) — for OTP and critical path where caller awaits result.
   */
  static async sendSync(input) {
    return NotificationService.send({ ...input, queue: false });
  }
  /**
   * Send via a specific channel regardless of global mode (admin test, explicit channel).
   */
  static async sendViaChannel(channel, input) {
    const upper = String(channel).toUpperCase();
    let providerInstance;

    if (upper === "EMAIL") {
      providerInstance = NotificationFactory.getEmailProvider();
      if (!input.recipient) throw new Error("recipient (email) is required");
    } else if (upper === "SMS") {
      providerInstance = NotificationFactory.getSmsProvider();
      const phone = input.phone || input.metadata?.phone;
      if (!phone) throw new Error("phone is required");
      input = { ...input, recipient: phone };
    } else {
      throw new Error(`Unknown channel: ${channel}`);
    }

    const job = NotificationService.buildJob({
      channel: upper,
      providerInstance,
      recipient: upper === "SMS" ? (input.phone || input.recipient) : input.recipient,
      subject: input.subject,
      message: input.message,
      html: input.html,
      metadata: input.metadata,
      notificationType: input.type || "DIRECT",
      createdBy: input.createdBy,
    });

    return NotificationService.deliverSync(job, {
      throwOnFailure: input.throwOnFailure,
    });
  }
}

module.exports = NotificationService;
