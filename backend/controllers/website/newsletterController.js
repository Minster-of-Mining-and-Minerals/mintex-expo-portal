"use strict";

const { Op } = require("sequelize");
const { NewsletterSubscriber } = require("../../models");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ["SUBSCRIBED", "UNSUBSCRIBED"];

/**
 * POST /api/public/newsletter/subscribe
 * Always answers the same way for a valid address, so the form never reveals
 * whether an email is already on the list.
 */
exports.subscribe = async (req, res) => {
  try {
    const body = req.body || {};
    if (body.website && String(body.website).trim()) {
      return res.status(201).json({ success: true, message: "Subscribed" });
    }
    const email = String(body.email || "").trim().toLowerCase().slice(0, 255);
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address" });
    }
    const locale = ["en", "am"].includes(body.locale) ? body.locale : null;
    const source = String(body.source || "footer").slice(0, 50);
    const now = new Date();

    const existing = await NewsletterSubscriber.findOne({ where: { email } });
    if (!existing) {
      await NewsletterSubscriber.create({ email, status: "SUBSCRIBED", source, locale, subscribed_at: now });
    } else if (existing.status !== "SUBSCRIBED") {
      await existing.update({ status: "SUBSCRIBED", subscribed_at: now, unsubscribed_at: null });
    }
    return res.status(201).json({ success: true, message: "Subscribed" });
  } catch (error) {
    // A double click can race two inserts of the same email; the unique index rejects the second.
    if (error?.name === "SequelizeUniqueConstraintError") {
      return res.status(201).json({ success: true, message: "Subscribed" });
    }
    console.error("newsletter subscribe", error);
    return res.status(500).json({ success: false, message: "Could not subscribe right now" });
  }
};

function buildWhere(query) {
  const where = {};
  const status = String(query.status || "").toUpperCase();
  if (STATUSES.includes(status)) where.status = status;
  if (query.search && String(query.search).trim()) {
    where.email = { [Op.iLike]: `%${String(query.search).trim()}%` };
  }
  return where;
}

/** GET /api/admin/newsletter-subscribers */
exports.listSubscribers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const { count, rows } = await NewsletterSubscriber.findAndCountAll({
      where: buildWhere(req.query),
      order: [["created_at", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    const [subscribed, unsubscribed] = await Promise.all([
      NewsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
      NewsletterSubscriber.count({ where: { status: "UNSUBSCRIBED" } }),
    ]);
    return res.status(200).json({
      success: true,
      data: rows,
      counts: { SUBSCRIBED: subscribed, UNSUBSCRIBED: unsubscribed },
      pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
    });
  } catch (error) {
    console.error("listSubscribers", error);
    return res.status(500).json({ success: false, message: "Could not load subscribers" });
  }
};

function csvCell(value) {
  if (value === null || value === undefined) return "";
  let s = value instanceof Date ? value.toISOString() : String(value);
  // Stop spreadsheet apps from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** GET /api/admin/newsletter-subscribers/export — CSV of the current filter (default: subscribed). */
exports.exportSubscribers = async (req, res) => {
  try {
    const query = { ...req.query };
    if (!query.status) query.status = "SUBSCRIBED";
    const rows = await NewsletterSubscriber.findAll({
      where: buildWhere(query),
      order: [["created_at", "ASC"]],
    });
    const header = ["email", "status", "source", "language", "subscribed_at", "unsubscribed_at"];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push(
        [r.email, r.status, r.source, r.locale, r.subscribed_at, r.unsubscribed_at].map(csvCell).join(",")
      );
    }
    const date = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="newsletter-subscribers-${date}.csv"`);
    // BOM so Excel opens UTF-8 correctly.
    return res.status(200).send(`\uFEFF${lines.join("\r\n")}`);
  } catch (error) {
    console.error("exportSubscribers", error);
    return res.status(500).json({ success: false, message: "Could not export subscribers" });
  }
};

/** PATCH /api/admin/newsletter-subscribers/:id — subscribe / unsubscribe. */
exports.updateSubscriber = async (req, res) => {
  try {
    const row = await NewsletterSubscriber.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Subscriber not found" });
    const status = String(req.body?.status || "").toUpperCase();
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const now = new Date();
    await row.update(
      status === "SUBSCRIBED"
        ? { status, subscribed_at: now, unsubscribed_at: null }
        : { status, unsubscribed_at: now }
    );
    return res.status(200).json({ success: true, message: "Subscriber updated", data: row });
  } catch (error) {
    console.error("updateSubscriber", error);
    return res.status(500).json({ success: false, message: "Could not update subscriber" });
  }
};
