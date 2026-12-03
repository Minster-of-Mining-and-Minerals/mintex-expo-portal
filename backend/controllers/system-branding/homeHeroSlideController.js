const { HomeHeroSlide, SystemBranding, Attachment, sequelize } = require("../../models");

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";
const MAX_TEXT = 2000;
const MEDIA_TYPES = ["IMAGE", "VIDEO"];
const INTERVALS = [4, 6, 8, 10, 12, 15];

const TITLE_SIZES = ["SM", "MD", "LG", "XL"];

const TEXT_FIELDS = [
  "badge_en",
  "badge_am",
  "title_en",
  "title_am",
  "highlight_en",
  "highlight_am",
  "description_en",
  "description_am",
  "primary_label_en",
  "primary_label_am",
  "secondary_label_en",
  "secondary_label_am",
];

function sanitizeText(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const s = String(value).trim();
  if (s === "") return null;
  return s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) : s;
}

/** Internal path ("/register") or http(s) URL only; anything else is rejected. */
function sanitizeUrl(value) {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null || String(value).trim() === "") return { ok: true, value: null };
  const s = String(value).trim();
  if (s.length > 500) return { ok: false };
  if (s.startsWith("/") && !s.startsWith("//")) return { ok: true, value: s };
  if (/^https?:\/\/[^\s]+$/i.test(s)) return { ok: true, value: s };
  return { ok: false };
}

function formatSlide(row) {
  const media = row?.media;
  return {
    slide_id: row.slide_id,
    media_type: row.media_type,
    media_attachment_id: row.media_attachment_id || null,
    media_file_path: media?.file_path ? String(media.file_path).replace(/\\/g, "/") : null,
    title_size: row.title_size || "LG",
    badge_en: row.badge_en ?? null,
    badge_am: row.badge_am ?? null,
    title_en: row.title_en ?? null,
    title_am: row.title_am ?? null,
    highlight_en: row.highlight_en ?? null,
    highlight_am: row.highlight_am ?? null,
    description_en: row.description_en ?? null,
    description_am: row.description_am ?? null,
    primary_label_en: row.primary_label_en ?? null,
    primary_label_am: row.primary_label_am ?? null,
    primary_url: row.primary_url ?? null,
    secondary_label_en: row.secondary_label_en ?? null,
    secondary_label_am: row.secondary_label_am ?? null,
    secondary_url: row.secondary_url ?? null,
    sort_order: row.sort_order,
    is_active: !!row.is_active,
    updated_at: row.updated_at,
  };
}

const INCLUDE_MEDIA = [{ model: Attachment, as: "media", required: false }];

async function readInterval() {
  const row = await SystemBranding.findByPk(BRANDING_ROW_ID, {
    attributes: ["branding_id", "hero_slide_interval_seconds"],
  });
  return row?.hero_slide_interval_seconds || 6;
}

/** Build the patch for create/update from the request body; returns { error } on bad input. */
async function buildPatch(body, { isCreate }) {
  const patch = {};

  if (body.media_type !== undefined) {
    const mt = String(body.media_type).toUpperCase();
    if (!MEDIA_TYPES.includes(mt)) return { error: "media_type must be IMAGE or VIDEO" };
    patch.media_type = mt;
  } else if (isCreate) {
    patch.media_type = "IMAGE";
  }

  if (body.media_attachment_id !== undefined) {
    if (body.media_attachment_id === null || body.media_attachment_id === "") {
      patch.media_attachment_id = null;
    } else {
      const att = await Attachment.findByPk(body.media_attachment_id);
      if (!att) return { error: "media_attachment_id not found" };
      patch.media_attachment_id = body.media_attachment_id;
    }
  }

  if (body.title_size !== undefined) {
    const ts = String(body.title_size).toUpperCase();
    if (!TITLE_SIZES.includes(ts)) return { error: "title_size must be SM, MD, LG or XL" };
    patch.title_size = ts;
  }

  for (const key of TEXT_FIELDS) {
    const v = sanitizeText(body[key]);
    if (v !== undefined) patch[key] = v;
  }

  for (const key of ["primary_url", "secondary_url"]) {
    const r = sanitizeUrl(body[key]);
    if (!r.ok) return { error: `${key} must start with / or be an http(s) link` };
    if (r.value !== undefined) patch[key] = r.value;
  }

  if (body.is_active !== undefined) patch.is_active = !!body.is_active;

  return { patch };
}

// ── Public ──────────────────────────────────────────────────────────────────

/** GET /api/system-branding/hero-slides — active slides in order + interval. */
const getPublicHeroSlides = async (req, res) => {
  try {
    const rows = await HomeHeroSlide.findAll({
      where: { is_active: true },
      include: INCLUDE_MEDIA,
      order: [
        ["sort_order", "ASC"],
        ["created_at", "ASC"],
      ],
    });
    return res.status(200).json({
      success: true,
      data: {
        interval_seconds: await readInterval(),
        slides: rows.map(formatSlide).filter((s) => s.media_file_path),
      },
    });
  } catch (error) {
    console.error("getPublicHeroSlides", error);
    return res.status(500).json({ success: false, message: "Could not load hero slides" });
  }
};

// ── Admin ───────────────────────────────────────────────────────────────────

/** GET /api/system-branding/hero-slides/admin — all slides (active and hidden). */
const listHeroSlides = async (req, res) => {
  try {
    const rows = await HomeHeroSlide.findAll({
      include: INCLUDE_MEDIA,
      order: [
        ["sort_order", "ASC"],
        ["created_at", "ASC"],
      ],
    });
    return res.status(200).json({
      success: true,
      data: { interval_seconds: await readInterval(), slides: rows.map(formatSlide) },
    });
  } catch (error) {
    console.error("listHeroSlides", error);
    return res.status(500).json({ success: false, message: "Could not load hero slides" });
  }
};

/** POST /api/system-branding/hero-slides — new slide, added at the end. */
const createHeroSlide = async (req, res) => {
  try {
    const { patch, error } = await buildPatch(req.body || {}, { isCreate: true });
    if (error) return res.status(400).json({ success: false, message: error });
    if (!patch.media_attachment_id) {
      return res.status(400).json({ success: false, message: "Add an image or a video for the slide" });
    }
    if (!patch.title_en && !patch.title_am) {
      return res.status(400).json({ success: false, message: "Add a title for the slide" });
    }
    const last = await HomeHeroSlide.max("sort_order");
    const now = new Date();
    const row = await HomeHeroSlide.create({
      ...patch,
      sort_order: Number.isFinite(last) ? last + 1 : 0,
      created_at: now,
      updated_at: now,
    });
    const fresh = await HomeHeroSlide.findByPk(row.slide_id, { include: INCLUDE_MEDIA });
    return res.status(201).json({ success: true, message: "Slide added", data: formatSlide(fresh) });
  } catch (error) {
    console.error("createHeroSlide", error);
    return res.status(500).json({ success: false, message: "Could not add the slide" });
  }
};

/** PUT /api/system-branding/hero-slides/:id */
const updateHeroSlide = async (req, res) => {
  try {
    const row = await HomeHeroSlide.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Slide not found" });

    const { patch, error } = await buildPatch(req.body || {}, { isCreate: false });
    if (error) return res.status(400).json({ success: false, message: error });

    const nextTitleEn = patch.title_en !== undefined ? patch.title_en : row.title_en;
    const nextTitleAm = patch.title_am !== undefined ? patch.title_am : row.title_am;
    if (!nextTitleEn && !nextTitleAm) {
      return res.status(400).json({ success: false, message: "Add a title for the slide" });
    }
    const nextMedia =
      patch.media_attachment_id !== undefined ? patch.media_attachment_id : row.media_attachment_id;
    if (!nextMedia) {
      return res.status(400).json({ success: false, message: "Add an image or a video for the slide" });
    }

    await row.update({ ...patch, updated_at: new Date() });
    const fresh = await HomeHeroSlide.findByPk(row.slide_id, { include: INCLUDE_MEDIA });
    return res.status(200).json({ success: true, message: "Slide saved", data: formatSlide(fresh) });
  } catch (error) {
    console.error("updateHeroSlide", error);
    return res.status(500).json({ success: false, message: "Could not save the slide" });
  }
};

/** DELETE /api/system-branding/hero-slides/:id — removes the slide; the uploaded file is kept. */
const deleteHeroSlide = async (req, res) => {
  try {
    const row = await HomeHeroSlide.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: "Slide not found" });
    await row.destroy();
    return res.status(200).json({ success: true, message: "Slide deleted" });
  } catch (error) {
    console.error("deleteHeroSlide", error);
    return res.status(500).json({ success: false, message: "Could not delete the slide" });
  }
};

/** PUT /api/system-branding/hero-slides/order — body { slide_ids: [...] } in the new order. */
const reorderHeroSlides = async (req, res) => {
  const ids = Array.isArray(req.body?.slide_ids) ? req.body.slide_ids : null;
  if (!ids || ids.length === 0) {
    return res.status(400).json({ success: false, message: "slide_ids must be a non-empty list" });
  }
  const t = await sequelize.transaction();
  try {
    const count = await HomeHeroSlide.count({ where: { slide_id: ids }, transaction: t });
    if (count !== ids.length) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Unknown slide in the list" });
    }
    const now = new Date();
    for (let i = 0; i < ids.length; i++) {
      await HomeHeroSlide.update(
        { sort_order: i, updated_at: now },
        { where: { slide_id: ids[i] }, transaction: t }
      );
    }
    await t.commit();
    return res.status(200).json({ success: true, message: "Order saved" });
  } catch (error) {
    await t.rollback();
    console.error("reorderHeroSlides", error);
    return res.status(500).json({ success: false, message: "Could not save the order" });
  }
};

/** PUT /api/system-branding/hero-slides/settings — body { interval_seconds }. */
const updateHeroSettings = async (req, res) => {
  try {
    const seconds = Number(req.body?.interval_seconds);
    if (!INTERVALS.includes(seconds)) {
      return res
        .status(400)
        .json({ success: false, message: `interval_seconds must be one of ${INTERVALS.join(", ")}` });
    }
    const row = await SystemBranding.findByPk(BRANDING_ROW_ID);
    if (!row) return res.status(404).json({ success: false, message: "Branding not set up yet" });
    await row.update({ hero_slide_interval_seconds: seconds, updated_at: new Date() });
    return res.status(200).json({ success: true, message: "Slideshow settings saved", data: { interval_seconds: seconds } });
  } catch (error) {
    console.error("updateHeroSettings", error);
    return res.status(500).json({ success: false, message: "Could not save slideshow settings" });
  }
};

module.exports = {
  getPublicHeroSlides,
  listHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
  updateHeroSettings,
};
