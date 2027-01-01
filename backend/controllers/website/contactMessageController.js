"use strict";

const { Op } = require("sequelize");
const { ContactMessage, SystemBranding, User } = require("../../models");
const NotificationService = require("../../services/notifications/NotificationService");
const logger = require("../../utils/logger");

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOPICS = ["GENERAL", "REGISTRATION", "EXHIBITING", "SPONSORSHIP", "MEDIA", "TECHNICAL"];
const STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED"];

const TOPIC_LABELS = {
  GENERAL: "General question",
  REGISTRATION: "Registration",
  EXHIBITING: "Exhibiting / booths",
  SPONSORSHIP: "Sponsorship",
  MEDIA: "Media & press",
  TECHNICAL: "Website problem",
};

function clean(value, max) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  if (!s) return null;
  return s.length > max ? s.slice(0, max) : s;
}

/** Tell the organisers by email. Never blocks or fails the visitor's request. */
async function notifyOrganisers(msg) {
  try {
    const branding = await SystemBranding.findByPk(BRANDING_ROW_ID, {
      attributes: ["contact_email"],
    });
    const to = branding?.contact_email;
    if (!to) return;
    const name = [msg.first_name, msg.last_name].filter(Boolean).join(" ");
    const lines = [
      `New message from the website Help & Contact form.`,
      ``,
      `From: ${name} <${msg.email}>`,
      msg.phone ? `Phone: ${msg.phone}` : null,
      msg.organization ? `Organisation: ${msg.organization}` : null,
      `Topic: ${TOPIC_LABELS[msg.topic] || msg.topic}`,
      ``,
      msg.message,
      ``,
      `Reply to the sender at ${msg.email}, then mark it as replied in the admin portal (Website › Contact Messages).`,
    ].filter((l) => l !== null);
    await NotificationService.sendViaChannel("EMAIL", {
      type: "CONTACT_MESSAGE",
      recipient: to,
      subject: `Website message: ${TOPIC_LABELS[msg.topic] || msg.topic} — ${name}`,
      message: lines.join("\n"),
      metadata: { contact_message_id: msg.message_id },
    });
  } catch (error) {
    logger.warn(`contactMessage: organiser email not sent (${error.message})`);
  }
}

/** POST /api/public/contact-messages — public Help & Contact form. */
exports.submitContactMessage = async (req, res) => {
  try {
    const body = req.body || {};

    // Honeypot: a hidden field people never fill in. Bots that do get a fake success.
    if (clean(body.website, 200)) {
      return res.status(201).json({ success: true, message: "Message received" });
    }

    const first_name = clean(body.first_name, 120);
    const last_name = clean(body.last_name, 120);
    const email = clean(body.email, 255)?.toLowerCase() || null;
    const phone = clean(body.phone, 50);
    const organization = clean(body.organization, 255);
    const topic = TOPICS.includes(String(body.topic || "").toUpperCase())
      ? String(body.topic).toUpperCase()
      : "GENERAL";
    const message = clean(body.message, 5000);
    const locale = ["en", "am"].includes(body.locale) ? body.locale : null;

    const errors = {};
    if (!first_name) errors.first_name = "First name is required";
    if (!email) errors.email = "Email address is required";
    else if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address";
    if (!message) errors.message = "Message is required";
    else if (message.length < 10) errors.message = "Message is too short (at least 10 characters)";
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please check the form", errors });
    }

    const row = await ContactMessage.create({
      first_name,
      last_name,
      email,
      phone,
      organization,
      topic,
      message,
      locale,
      status: "NEW",
      ip_address: clean(req.ip, 64),
      user_agent: clean(req.get("user-agent"), 500),
    });

    notifyOrganisers(row);

    return res.status(201).json({ success: true, message: "Message received" });
  } catch (error) {
    console.error("submitContactMessage", error);
    return res.status(500).json({ success: false, message: "Could not send your message" });
  }
};

function formatMessage(row) {
  const plain = row.toJSON ? row.toJSON() : row;
  const handler = plain.handler
    ? {
        user_id: plain.handler.user_id,
        name: plain.handler.full_name || plain.handler.email,
      }
    : null;
  delete plain.handler;
  return { ...plain, handler };
}

/** GET /api/admin/contact-messages — inbox list with status counts. */
exports.listContactMessages = async (req, res) => {
  try {
    const { status, topic, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const where = {};
    if (status && STATUSES.includes(String(status).toUpperCase())) {
      where.status = String(status).toUpperCase();
    } else {
      // Archived messages are only shown when asked for.
      where.status = { [Op.ne]: "ARCHIVED" };
    }
    if (topic && TOPICS.includes(String(topic).toUpperCase())) {
      where.topic = String(topic).toUpperCase();
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { first_name: { [Op.iLike]: q } },
        { last_name: { [Op.iLike]: q } },
        { email: { [Op.iLike]: q } },
        { organization: { [Op.iLike]: q } },
        { message: { [Op.iLike]: q } },
      ];
    }

    const { count, rows } = await ContactMessage.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit,
      offset: (page - 1) * limit,
      include: [
        { model: User, as: "handler", attributes: ["user_id", "full_name", "email"], required: false },
      ],
    });

    const grouped = await ContactMessage.findAll({
      attributes: ["status", [ContactMessage.sequelize.fn("COUNT", ContactMessage.sequelize.col("message_id")), "count"]],
      group: ["status"],
      raw: true,
    });
    const counts = { NEW: 0, READ: 0, REPLIED: 0, ARCHIVED: 0 };
    for (const g of grouped) counts[g.status] = Number(g.count) || 0;

    return res.status(200).json({
      success: true,
      data: rows.map(formatMessage),
      counts,
      pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
    });
  } catch (error) {
    console.error("listContactMessages", error);
    return res.status(500).json({ success: false, message: "Could not load messages" });
  }
};

/** PATCH /api/admin/contact-messages/:id — change status and/or internal notes. */
exports.updateContactMessage = async (req, res) => {
  try {
    const row = await ContactMessage.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Message not found" });

    const body = req.body || {};
    const patch = {};
    if (body.status !== undefined) {
      const s = String(body.status).toUpperCase();
      if (!STATUSES.includes(s)) {
        return res.status(400).json({ success: false, message: "Invalid status" });
      }
      patch.status = s;
      if (s !== "NEW") {
        patch.handled_by = req.user?.user_id || null;
        patch.handled_at = new Date();
      }
    }
    if (body.admin_notes !== undefined) patch.admin_notes = clean(body.admin_notes, 5000);

    await row.update(patch);
    const fresh = await ContactMessage.findByPk(row.message_id, {
      include: [
        { model: User, as: "handler", attributes: ["user_id", "full_name", "email"], required: false },
      ],
    });
    return res.status(200).json({ success: true, message: "Message updated", data: formatMessage(fresh) });
  } catch (error) {
    console.error("updateContactMessage", error);
    return res.status(500).json({ success: false, message: "Could not update message" });
  }
};
