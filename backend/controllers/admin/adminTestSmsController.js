"use strict";

const NotificationService = require("../../services/notifications/NotificationService");
const { isGlobalAdminUser } = require("../../utils/roleAccessScope");

const testSms = async (req, res) => {
  try {
    if (!isGlobalAdminUser(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const { phone, message } = req.body || {};

    if (!phone || !String(phone).trim()) {
      return res.status(400).json({
        success: false,
        message: "phone is required",
      });
    }

    if (!message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: "message is required",
      });
    }

    const result = await NotificationService.sendViaChannel("SMS", {
      type: "ADMIN_TEST_SMS",
      phone: String(phone).trim(),
      message: String(message).trim(),
      createdBy: req.user?.user_id,
    });

    return res.status(200).json({
      success: true,
      response: result.response ?? result.providerResponse ?? result,
      messageId: result.messageId ?? null,
      provider: result.provider ?? "SMS_GATEWAY",
    });
  } catch (error) {
    console.error("admin testSms error:", error);
    return res.status(200).json({
      success: false,
      error: error.message || "Test SMS failed",
    });
  }
};

module.exports = {
  testSms,
};
