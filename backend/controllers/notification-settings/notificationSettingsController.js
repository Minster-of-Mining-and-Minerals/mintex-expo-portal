"use strict";

const { Op } = require("sequelize");
const NotificationService = require("../../services/notifications/NotificationService");
const {
  checkSmsGatewayConnection,
  isSmsConnectivityError,
} = require("../../services/notifications/smsGatewayHealth");
const { NotificationLog } = require("../../models");
const {
  getNotificationSettings,
  updateNotificationSettings,
  formatSettings,
} = require("../../services/notifications/notificationSettingsService");
const {
  parsePagination,
  buildMeta,
} = require("../../utils/pagination");

const VALID_MODES = ["EMAIL_ONLY", "SMS_ONLY", "EMAIL_SMS"];
const VALID_SMS_PROVIDERS = ["SMS_GATEWAY"];
const VALID_EMAIL_PROVIDERS = ["SMTP"];

const getSettings = async (_req, res) => {
  try {
    const settings = await getNotificationSettings();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error("getNotificationSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load notification settings",
    });
  }
};

const updateSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const patch = {};

    if (body.notification_mode !== undefined) {
      const mode = String(body.notification_mode).toUpperCase();
      if (!VALID_MODES.includes(mode)) {
        return res.status(400).json({
          success: false,
          message: `notification_mode must be one of: ${VALID_MODES.join(", ")}`,
        });
      }
      patch.notification_mode = mode;
      patch.email_enabled = mode === "EMAIL_ONLY" || mode === "EMAIL_SMS";
      patch.sms_enabled = mode === "SMS_ONLY" || mode === "EMAIL_SMS";
    }

    if (body.sms_provider !== undefined) {
      const provider = String(body.sms_provider).toUpperCase();
      if (!VALID_SMS_PROVIDERS.includes(provider)) {
        return res.status(400).json({
          success: false,
          message: `sms_provider must be one of: ${VALID_SMS_PROVIDERS.join(", ")}`,
        });
      }
      patch.sms_provider = provider;
    }

    if (body.email_provider !== undefined) {
      const provider = String(body.email_provider).toUpperCase();
      if (!VALID_EMAIL_PROVIDERS.includes(provider)) {
        return res.status(400).json({
          success: false,
          message: `email_provider must be one of: ${VALID_EMAIL_PROVIDERS.join(", ")}`,
        });
      }
      patch.email_provider = provider;
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update",
      });
    }

    const updated = await updateNotificationSettings(patch);
    return res.status(200).json({
      success: true,
      message: "Notification settings updated",
      data: updated,
    });
  } catch (error) {
    console.error("updateNotificationSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update notification settings",
    });
  }
};

const sendTestNotification = async (req, res) => {
  try {
    const { channel, recipient, phone, message } = req.body || {};
    const testMessage =
      message ||
      "This is a test notification from system settings.";

    if (channel === "EMAIL") {
      if (!recipient) {
        return res.status(400).json({
          success: false,
          message: "recipient (email) is required for test email",
        });
      }
      await NotificationService.sendViaChannel("EMAIL", {
        type: "TEST_EMAIL",
        recipient,
        subject: "Test notification",
        message: testMessage,
        createdBy: req.user?.user_id,
      });
    } else if (channel === "SMS") {
      if (!phone) {
        return res.status(400).json({
          success: false,
          message: "phone is required for test SMS",
        });
      }
      const reachable = await checkSmsGatewayConnection();
      if (!reachable) {
        return res.status(503).json({
          success: false,
          message:
            "SMS gateway is unreachable from this server. Connect via VPN or run the backend on the same network as http://10.32.141.16:13013.",
          errorType: "UNREACHABLE",
          gateway: process.env.SMS_BASE_URL || null,
        });
      }

      const result = await NotificationService.sendViaChannel("SMS", {
        type: "TEST_SMS",
        phone,
        message: testMessage,
        createdBy: req.user?.user_id,
        throwOnFailure: false,
      });

      if (result.success === false) {
        const status = isSmsConnectivityError(result.error) ? 503 : 502;
        return res.status(status).json({
          success: false,
          message: result.error,
          error: result.error,
          errorType: result.errorType ?? null,
          messageId: result.messageId ?? null,
          provider: result.provider ?? "SMS_GATEWAY",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Test SMS sent successfully",
        response: result.response ?? result.providerResponse ?? result,
        messageId: result.messageId ?? null,
        provider: result.provider ?? "SMS_GATEWAY",
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "channel must be EMAIL or SMS",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Test ${channel} sent successfully`,
    });
  } catch (error) {
    console.error("sendTestNotification error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Test notification failed",
    });
  }
};

const listLogs = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const where = {};

    if (req.query.channel) {
      where.channel = String(req.query.channel).toUpperCase();
    }
    if (req.query.status) {
      where.status = String(req.query.status).toUpperCase();
    }
    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where[Op.or] = [
        { recipient: { [Op.iLike]: term } },
        { subject: { [Op.iLike]: term } },
        { message: { [Op.iLike]: term } },
      ];
    }

    const { rows, count } = await NotificationLog.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit,
      offset,
    });

    return res.status(200).json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("listNotificationLogs error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load notification logs",
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
  sendTestNotification,
  listLogs,
  VALID_MODES,
  VALID_SMS_PROVIDERS,
};
