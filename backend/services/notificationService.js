"use strict";

const { Op } = require("sequelize");
const { Notification } = require("../models");
const { parsePagination, buildMeta } = require("../utils/pagination");

async function listForUser(userId, query = {}) {
  const { unread_only, page = 1, limit = 20 } = query;
  const { page: p, limit: l, offset } = parsePagination({ page, limit });

  const where = {
    recipient_id: userId,
    recipient_type: "internal",
  };
  if (unread_only === "true" || unread_only === true) {
    where.is_read = false;
  }

  const { count, rows } = await Notification.findAndCountAll({
    where,
    order: [["created_at", "DESC"]],
    limit: l,
    offset,
  });

  return { data: rows, meta: buildMeta(count, p, l) };
}

async function getUnreadCount(userId) {
  return Notification.count({
    where: {
      recipient_id: userId,
      recipient_type: "internal",
      is_read: false,
    },
  });
}

async function markAsRead(notificationId, userId) {
  const row = await Notification.findOne({
    where: {
      notification_id: notificationId,
      recipient_id: userId,
      recipient_type: "internal",
    },
  });
  if (!row) {
    const err = new Error("Notification not found.");
    err.status = 404;
    throw err;
  }
  if (!row.is_read) {
    await row.update({ is_read: true });
  }
  return row;
}

async function markAllAsRead(userId) {
  const [updated] = await Notification.update(
    { is_read: true },
    {
      where: {
        recipient_id: userId,
        recipient_type: "internal",
        is_read: false,
      },
    }
  );
  return { updated };
}

module.exports = {
  listForUser,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
