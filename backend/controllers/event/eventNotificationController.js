"use strict";

const { EventNotification, User, Event } = require("../../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { parsePagination, buildMeta } = require("../../utils/pagination");

/**
 * List notifications for current user or email
 */
const listNotifications = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const email = req.user?.email || req.query.email;
    const { is_read, type, event_id } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const orClauses = [];
    if (userId) orClauses.push({ recipient_user_id: userId });
    if (email) orClauses.push({ recipient_email: email });
    // Also include global announcements
    orClauses.push({ recipient_user_id: null, recipient_email: null });

    const where = {
      [Op.or]: orClauses,
    };

    if (is_read !== undefined) {
      where.is_read = is_read === "true" || is_read === true;
    }

    if (type) where.type = type;
    if (event_id) where.event_id = event_id;

    const { count, rows } = await EventNotification.findAndCountAll({
      where,
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: rows,
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error in listNotifications:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get unread notification count
 */
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const email = req.user?.email || req.query.email;

    const orClauses = [];
    if (userId) orClauses.push({ recipient_user_id: userId });
    if (email) orClauses.push({ recipient_email: email });
    orClauses.push({ recipient_user_id: null, recipient_email: null });

    const count = await EventNotification.count({
      where: {
        is_read: false,
        [Op.or]: orClauses,
      },
    });

    return res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("Error in getUnreadCount:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Mark notification as read
 */
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === "mark-all-read") {
      const userId = req.user?.user_id;
      const email = req.user?.email || req.body.email;

      const orClauses = [];
      if (userId) orClauses.push({ recipient_user_id: userId });
      if (email) orClauses.push({ recipient_email: email });

      if (orClauses.length > 0) {
        await EventNotification.update(
          { is_read: true, read_at: new Date() },
          { where: { [Op.or]: orClauses, is_read: false } }
        );
      }

      return res.status(200).json({
        success: true,
        message: "All notifications marked as read",
      });
    }

    const notification = await EventNotification.findByPk(id);
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    await notification.update({
      is_read: true,
      read_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    console.error("Error in markAsRead:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin creates announcement
 */
const createAnnouncement = async (req, res) => {
  try {
    const { event_id, title, message, priority = "NORMAL", recipient_email } = req.body;

    if (!title || !message) {
      return res.status(400).json({ success: false, message: "Title and message are required" });
    }

    const notification = await EventNotification.create({
      id: uuidv4(),
      event_id: event_id || null,
      recipient_email: recipient_email || null,
      title,
      message,
      type: "ANNOUNCEMENT",
      priority,
      channel: "IN_APP",
      is_read: false,
    });

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully",
      data: notification,
    });
  } catch (error) {
    console.error("Error in createAnnouncement:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  listNotifications,
  getUnreadCount,
  markAsRead,
  createAnnouncement,
};

