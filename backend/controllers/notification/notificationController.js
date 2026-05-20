"use strict";

const notificationService = require("../../services/notificationService");

const getMyNotifications = async (req, res) => {
  try {
    const result = await notificationService.listForUser(req.user.user_id, req.query);
    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch notifications.",
    });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const count = await notificationService.getUnreadCount(req.user.user_id);
    return res.status(200).json({ success: true, data: { count } });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch unread count.",
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const data = await notificationService.markAsRead(
      req.params.id,
      req.user.user_id
    );
    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update notification.",
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const data = await notificationService.markAllAsRead(req.user.user_id);
    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update notifications.",
    });
  }
};

module.exports = {
  getMyNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
};
