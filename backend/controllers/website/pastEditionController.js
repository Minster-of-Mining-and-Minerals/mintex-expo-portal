"use strict";

const { UniqueConstraintError } = require("sequelize");
const { PastEdition, PastEditionsSettings } = require("../../models");

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const MAX_TITLE = 150;
const MAX_DESCRIPTION = 5000;
const MAX_PHOTOS = 200;

const PUBLIC_EDITION_FIELDS = ["edition_id", "year", "title", "description", "images"];
const SETTINGS_FIELDS = ["video_url", "poster_url", "watch_url", "watch_label", "figure_value", "figure_label", "intro_text"];

const has = (body, k) => Object.prototype.hasOwnProperty.call(body, k);
const oneLine = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const userId = (req) => req.user?.user_id || req.user?.id || null;

// Uploaded files (uploads/...), images shipped with the site (/...), or full web addresses.
const isFilePath = (v) => /^(uploads\/|\/(?!\/)|https?:\/\/)/i.test(v);

function readEdition(body, { partial }) {
  const errors = {};
  const values = {};

  if (!partial || has(body, "year")) {
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) errors.year = `Enter a year between ${MIN_YEAR} and ${MAX_YEAR}`;
    else values.year = year;
  }
  if (!partial || has(body, "title")) {
    const title = oneLine(body.title);
    if (!title) errors.title = "Enter a title, for example “MINTEX Ethiopia 2025”";
    else if (title.length > MAX_TITLE) errors.title = `Keep the title under ${MAX_TITLE} characters`;
    else values.title = title;
  }
  if (has(body, "description")) {
    const text = String(body.description ?? "").trim();
    if (text.length > MAX_DESCRIPTION) errors.description = `Keep the description under ${MAX_DESCRIPTION} characters`;
    else values.description = text || null;
  }
  if (!partial || has(body, "images")) {
    const list = body.images ?? [];
    if (!Array.isArray(list)) errors.images = "Photos must be a list";
    else {
      const images = list.map((v) => String(v ?? "").trim().replace(/\\/g, "/")).filter(Boolean);
      if (images.length > MAX_PHOTOS) errors.images = `Up to ${MAX_PHOTOS} photos per edition`;
      else if (images.some((v) => !isFilePath(v) || v.length > 500)) errors.images = "One of the photos has an invalid address";
      else values.images = images;
    }
  }
  if (has(body, "is_published")) values.is_published = Boolean(body.is_published);
  return { errors, values };
}

function readSettings(body) {
  const errors = {};
  const values = {};
  const text = (k, max, label) => {
    if (!has(body, k)) return;
    const v = oneLine(body[k]);
    if (v.length > max) errors[k] = `Keep the ${label} under ${max} characters`;
    else values[k] = v || null;
  };
  for (const k of ["video_url", "poster_url"]) {
    if (!has(body, k)) continue;
    const v = String(body[k] ?? "").trim().replace(/\\/g, "/");
    if (v && (!isFilePath(v) || v.length > 500)) errors[k] = "Upload the file again";
    else values[k] = v || null;
  }
  if (has(body, "watch_url")) {
    const v = String(body.watch_url ?? "").trim();
    if (v && !/^https?:\/\//i.test(v)) errors.watch_url = "Enter a full address starting with https://";
    else if (v.length > 500) errors.watch_url = "The link is too long";
    else values.watch_url = v || null;
  }
  text("watch_label", 80, "button text");
  text("figure_value", 12, "figure");
  text("figure_label", 60, "figure caption");
  text("intro_text", 400, "text");
  if (values.figure_value && !values.figure_label && has(body, "figure_label")) errors.figure_label = "Add a caption for the figure";
  return { errors, values };
}

async function getSettings() {
  const [row] = await PastEditionsSettings.findOrCreate({ where: { settings_id: 1 }, defaults: { settings_id: 1 } });
  return row;
}

const pickSettings = (row) => Object.fromEntries(SETTINGS_FIELDS.map((k) => [k, row[k] ?? null]));

/** GET /api/public/past-editions: published editions (newest first) and the home section content. */
exports.getPublicPastEditions = async (req, res) => {
  try {
    const [editions, settings] = await Promise.all([
      PastEdition.findAll({ attributes: PUBLIC_EDITION_FIELDS, where: { is_published: true }, order: [["year", "DESC"]] }),
      getSettings(),
    ]);
    return res.status(200).json({ success: true, data: { editions, settings: pickSettings(settings) } });
  } catch (error) {
    console.error("getPublicPastEditions", error);
    return res.status(500).json({ success: false, message: "Could not load past editions" });
  }
};

/** GET /api/admin/past-editions: every edition (published or not) and the settings. */
exports.listPastEditions = async (req, res) => {
  try {
    const [editions, settings] = await Promise.all([
      PastEdition.findAll({ order: [["year", "DESC"]] }),
      getSettings(),
    ]);
    return res.status(200).json({ success: true, data: { editions, settings: pickSettings(settings) } });
  } catch (error) {
    console.error("listPastEditions", error);
    return res.status(500).json({ success: false, message: "Could not load past editions" });
  }
};

const yearTaken = (res, year) =>
  res.status(409).json({ success: false, message: `There is already an edition for ${year}`, errors: { year: `${year} already has an edition` } });

/** POST /api/admin/past-editions */
exports.createPastEdition = async (req, res) => {
  try {
    const { errors, values } = readEdition(req.body || {}, { partial: false });
    if (Object.keys(errors).length) return res.status(400).json({ success: false, message: "Please check the highlighted fields", errors });
    if (await PastEdition.findOne({ where: { year: values.year } })) return yearTaken(res, values.year);
    const row = await PastEdition.create({ ...values, created_by: userId(req) });
    return res.status(201).json({ success: true, message: "Edition added", data: row });
  } catch (error) {
    if (error instanceof UniqueConstraintError) return yearTaken(res, req.body?.year);
    console.error("createPastEdition", error);
    return res.status(500).json({ success: false, message: "Could not add the edition" });
  }
};

/** PATCH /api/admin/past-editions/:id */
exports.updatePastEdition = async (req, res) => {
  try {
    const row = await PastEdition.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Edition not found" });
    const { errors, values } = readEdition(req.body || {}, { partial: true });
    if (Object.keys(errors).length) return res.status(400).json({ success: false, message: "Please check the highlighted fields", errors });
    if (values.year && values.year !== row.year && (await PastEdition.findOne({ where: { year: values.year } }))) {
      return yearTaken(res, values.year);
    }
    await row.update(values);
    return res.status(200).json({ success: true, message: "Edition updated", data: row });
  } catch (error) {
    if (error instanceof UniqueConstraintError) return yearTaken(res, req.body?.year);
    console.error("updatePastEdition", error);
    return res.status(500).json({ success: false, message: "Could not update the edition" });
  }
};

/** DELETE /api/admin/past-editions/:id (photo files stay on the server) */
exports.deletePastEdition = async (req, res) => {
  try {
    const deleted = await PastEdition.destroy({ where: { edition_id: req.params.id } });
    if (!deleted) return res.status(404).json({ success: false, message: "Edition not found" });
    return res.status(200).json({ success: true, message: "Edition deleted" });
  } catch (error) {
    console.error("deletePastEdition", error);
    return res.status(500).json({ success: false, message: "Could not delete the edition" });
  }
};

/** PUT /api/admin/past-editions-settings */
exports.updatePastEditionsSettings = async (req, res) => {
  try {
    const { errors, values } = readSettings(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ success: false, message: "Please check the highlighted fields", errors });
    const row = await getSettings();
    await row.update({ ...values, updated_by: userId(req) });
    return res.status(200).json({ success: true, message: "Section saved", data: pickSettings(row) });
  } catch (error) {
    console.error("updatePastEditionsSettings", error);
    return res.status(500).json({ success: false, message: "Could not save the section" });
  }
};
