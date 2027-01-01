"use strict";

const { Op } = require("sequelize");
const { NewsAnnouncement, sequelize } = require("../../models");

const MAX_TEXT = 200;
const MAX_TAG = 24;
const PUBLIC_FIELDS = ["announcement_id", "tag_en", "tag_am", "text_en", "text_am", "link_url"];

const clean = (v, max) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
};

function parseDate(v) {
  if (v === null || v === undefined || v === "") return { ok: true, value: null };
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? { ok: false } : { ok: true, value: d };
}

/** Validates a create/update body. Returns { errors } or { values } (only keys present). */
function readBody(body, { partial }) {
  const errors = {};
  const values = {};
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);

  if (!partial || has("text_en")) {
    const raw = String(body.text_en ?? "").trim();
    if (!raw) errors.text_en = "Enter the announcement text";
    else if (raw.length > MAX_TEXT) errors.text_en = `Keep it under ${MAX_TEXT} characters`;
    else values.text_en = clean(raw, MAX_TEXT);
  }
  if (has("text_am")) {
    if (String(body.text_am ?? "").trim().length > MAX_TEXT) errors.text_am = `Keep it under ${MAX_TEXT} characters`;
    else values.text_am = clean(body.text_am, MAX_TEXT);
  }
  for (const k of ["tag_en", "tag_am"]) {
    if (!has(k)) continue;
    if (String(body[k] ?? "").trim().length > MAX_TAG) errors[k] = `Keep the tag under ${MAX_TAG} characters`;
    else values[k] = clean(body[k], MAX_TAG);
  }
  if (has("link_url")) {
    const url = String(body.link_url ?? "").trim();
    if (url && !/^(\/(?!\/)|https?:\/\/)/i.test(url)) errors.link_url = "Use a page on this site (starting with /) or a full https:// address";
    else if (url.length > 500) errors.link_url = "The link is too long";
    else values.link_url = url || null;
  }
  for (const k of ["starts_at", "ends_at"]) {
    if (!has(k)) continue;
    const d = parseDate(body[k]);
    if (!d.ok) errors[k] = "Enter a valid date and time";
    else values[k] = d.value;
  }
  if (has("is_active")) values.is_active = Boolean(body.is_active);
  return { errors, values };
}

/** GET /api/public/news-announcements: what the news bar shows right now. */
exports.listPublicAnnouncements = async (req, res) => {
  try {
    const now = new Date();
    const rows = await NewsAnnouncement.findAll({
      attributes: PUBLIC_FIELDS,
      where: {
        is_active: true,
        [Op.and]: [
          { [Op.or]: [{ starts_at: null }, { starts_at: { [Op.lte]: now } }] },
          { [Op.or]: [{ ends_at: null }, { ends_at: { [Op.gt]: now } }] },
        ],
      },
      order: [["sort_order", "ASC"], ["created_at", "DESC"]],
      limit: 20,
    });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("listPublicAnnouncements", error);
    return res.status(500).json({ success: false, message: "Could not load announcements" });
  }
};

/** GET /api/admin/news-announcements */
exports.listAnnouncements = async (req, res) => {
  try {
    const rows = await NewsAnnouncement.findAll({
      include: [{ association: "creator", attributes: ["user_id", "full_name"] }],
      order: [["sort_order", "ASC"], ["created_at", "DESC"]],
    });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("listAnnouncements", error);
    return res.status(500).json({ success: false, message: "Could not load announcements" });
  }
};

/** POST /api/admin/news-announcements: new items go to the top of the list. */
exports.createAnnouncement = async (req, res) => {
  try {
    const { errors, values } = readBody(req.body || {}, { partial: false });
    const start = values.starts_at ?? null;
    const end = values.ends_at ?? null;
    if (start && end && end <= start) errors.ends_at = "Show until must be after show from";
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please check the highlighted fields", errors });
    }
    const min = (await NewsAnnouncement.min("sort_order")) ?? 1;
    const row = await NewsAnnouncement.create({
      ...values,
      sort_order: Number(min) - 1,
      created_by: req.user?.user_id || req.user?.id || null,
    });
    return res.status(201).json({ success: true, message: "Announcement added", data: row });
  } catch (error) {
    console.error("createAnnouncement", error);
    return res.status(500).json({ success: false, message: "Could not add the announcement" });
  }
};

/** PATCH /api/admin/news-announcements/:id */
exports.updateAnnouncement = async (req, res) => {
  try {
    const row = await NewsAnnouncement.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Announcement not found" });
    const { errors, values } = readBody(req.body || {}, { partial: true });
    const start = "starts_at" in values ? values.starts_at : row.starts_at;
    const end = "ends_at" in values ? values.ends_at : row.ends_at;
    if (start && end && new Date(end) <= new Date(start)) errors.ends_at = "Show until must be after show from";
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please check the highlighted fields", errors });
    }
    await row.update(values);
    return res.status(200).json({ success: true, message: "Announcement updated", data: row });
  } catch (error) {
    console.error("updateAnnouncement", error);
    return res.status(500).json({ success: false, message: "Could not update the announcement" });
  }
};

/** PUT /api/admin/news-announcements/order  body: { ids: [...] } in display order. */
exports.reorderAnnouncements = async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : null;
  if (!ids || !ids.length || new Set(ids).size !== ids.length) {
    return res.status(400).json({ success: false, message: "Send the announcement ids in their new order" });
  }
  try {
    await sequelize.transaction(async (transaction) => {
      for (let i = 0; i < ids.length; i += 1) {
        await NewsAnnouncement.update({ sort_order: i }, { where: { announcement_id: ids[i] }, transaction });
      }
    });
    return res.status(200).json({ success: true, message: "Order saved" });
  } catch (error) {
    console.error("reorderAnnouncements", error);
    return res.status(500).json({ success: false, message: "Could not save the order" });
  }
};

/** DELETE /api/admin/news-announcements/:id */
exports.deleteAnnouncement = async (req, res) => {
  try {
    const deleted = await NewsAnnouncement.destroy({ where: { announcement_id: req.params.id } });
    if (!deleted) return res.status(404).json({ success: false, message: "Announcement not found" });
    return res.status(200).json({ success: true, message: "Announcement deleted" });
  } catch (error) {
    console.error("deleteAnnouncement", error);
    return res.status(500).json({ success: false, message: "Could not delete the announcement" });
  }
};
