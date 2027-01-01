"use strict";

const { sequelize, Faq } = require("../../models");

const MAX_QUESTION = 200;
const MAX_ANSWER = 3000;
const AUDIENCES = ["visitors", "exhibitors", "sponsors"];
const PUBLIC_FIELDS = ["faq_id", "question", "answer", "audiences", "show_on_home"];

const has = (body, k) => Object.prototype.hasOwnProperty.call(body, k);
const userId = (req) => req.user?.user_id || req.user?.id || null;

function readFaq(body, { partial }) {
  const errors = {};
  const values = {};

  if (!partial || has(body, "question")) {
    const q = String(body.question ?? "").replace(/\s+/g, " ").trim();
    if (!q) errors.question = "Enter the question";
    else if (q.length > MAX_QUESTION) errors.question = `Keep the question under ${MAX_QUESTION} characters`;
    else values.question = q;
  }
  if (!partial || has(body, "answer")) {
    const a = String(body.answer ?? "").replace(/\r\n/g, "\n").trim();
    if (!a) errors.answer = "Enter the answer";
    else if (a.length > MAX_ANSWER) errors.answer = `Keep the answer under ${MAX_ANSWER} characters`;
    else if (/\]\((?!\/(?!\/)|https?:\/\/|mailto:)[^)]*\)/i.test(a)) errors.answer = "Links must start with / (a page on this site), https:// or mailto:";
    else values.answer = a;
  }
  if (!partial || has(body, "audiences")) {
    const list = body.audiences ?? [];
    if (!Array.isArray(list) || list.some((v) => !AUDIENCES.includes(v))) errors.audiences = "Choose who the question is for";
    else values.audiences = AUDIENCES.filter((v) => list.includes(v));
  }
  if (has(body, "show_on_home")) values.show_on_home = Boolean(body.show_on_home);
  if (has(body, "is_published")) values.is_published = Boolean(body.is_published);
  return { errors, values };
}

const ORDER = [["sort_order", "ASC"], ["created_at", "ASC"]];

/** GET /api/public/faqs : published questions in order. */
exports.getPublicFaqs = async (_req, res) => {
  try {
    const rows = await Faq.findAll({ where: { is_published: true }, attributes: PUBLIC_FIELDS, order: ORDER });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("getPublicFaqs", error);
    return res.status(500).json({ success: false, message: "Could not load the questions" });
  }
};

/** GET /api/admin/faqs */
exports.listFaqs = async (_req, res) => {
  try {
    const rows = await Faq.findAll({ order: ORDER });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("listFaqs", error);
    return res.status(500).json({ success: false, message: "Could not load the questions" });
  }
};

/** POST /api/admin/faqs : new questions go to the end of the list. */
exports.createFaq = async (req, res) => {
  const { errors, values } = readFaq(req.body || {}, { partial: false });
  if (Object.keys(errors).length) return res.status(400).json({ success: false, message: "Check the highlighted fields", errors });
  try {
    const max = (await Faq.max("sort_order")) ?? -1;
    const row = await Faq.create({ ...values, sort_order: max + 1, created_by: userId(req) });
    return res.status(201).json({ success: true, data: row, message: "Question added" });
  } catch (error) {
    console.error("createFaq", error);
    return res.status(500).json({ success: false, message: "Could not save the question" });
  }
};

/** PATCH /api/admin/faqs/:id */
exports.updateFaq = async (req, res) => {
  const { errors, values } = readFaq(req.body || {}, { partial: true });
  if (Object.keys(errors).length) return res.status(400).json({ success: false, message: "Check the highlighted fields", errors });
  try {
    const row = await Faq.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Question not found" });
    await row.update(values);
    return res.status(200).json({ success: true, data: row, message: "Question updated" });
  } catch (error) {
    console.error("updateFaq", error);
    return res.status(500).json({ success: false, message: "Could not save the question" });
  }
};

/** PUT /api/admin/faqs/order  body: { ids: [...] } in the new order. */
exports.reorderFaqs = async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : null;
  if (!ids || !ids.length || new Set(ids).size !== ids.length) {
    return res.status(400).json({ success: false, message: "Send the question ids in their new order" });
  }
  try {
    await sequelize.transaction(async (transaction) => {
      for (let i = 0; i < ids.length; i += 1) {
        await Faq.update({ sort_order: i }, { where: { faq_id: ids[i] }, transaction });
      }
    });
    return res.status(200).json({ success: true, message: "Order saved" });
  } catch (error) {
    console.error("reorderFaqs", error);
    return res.status(500).json({ success: false, message: "Could not save the order" });
  }
};

/** DELETE /api/admin/faqs/:id */
exports.deleteFaq = async (req, res) => {
  try {
    const deleted = await Faq.destroy({ where: { faq_id: req.params.id } });
    if (!deleted) return res.status(404).json({ success: false, message: "Question not found" });
    return res.status(200).json({ success: true, message: "Question deleted" });
  } catch (error) {
    console.error("deleteFaq", error);
    return res.status(500).json({ success: false, message: "Could not delete the question" });
  }
};
