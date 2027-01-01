const { SystemBranding, Attachment } = require("../../models");

const BRANDING_ROW_ID = "a0000000-0000-4000-8000-000000000001";

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

const MAX_TEXT = 12000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeText(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const s = String(value).trim();
  if (s === "") return null;
  return s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) : s;
}

const BRANDING_INCLUDE = [
  { model: Attachment, as: "logo", required: false },
  { model: Attachment, as: "heroImage", required: false },
];

function normalizePath(filePath) {
  return filePath ? String(filePath).replace(/\\/g, "/") : null;
}

function formatBrandingPayload(row) {
  const logo = row?.logo;
  const logo_file_path = logo?.file_path
    ? String(logo.file_path).replace(/\\/g, "/")
    : null;
  return {
    primary_hex: row?.primary_hex || "#d4af37",
    accent_hex: row?.accent_hex || "#000000",
    logo_attachment_id: row?.logo_attachment_id || null,
    logo_file_path,
    hero_image_attachment_id: row?.hero_image_attachment_id || null,
    hero_image_file_path: normalizePath(row?.heroImage?.file_path),
    system_name_en: row?.system_name_en ?? null,
    system_name_am: row?.system_name_am ?? null,
    hero_tagline_en: row?.hero_tagline_en ?? null,
    hero_tagline_am: row?.hero_tagline_am ?? null,
    hero_badge_en: row?.hero_badge_en ?? null,
    hero_badge_am: row?.hero_badge_am ?? null,
    hero_description_en: row?.hero_description_en ?? null,
    hero_description_am: row?.hero_description_am ?? null,
    contact_email: row?.contact_email ?? null,
    contact_phone: row?.contact_phone ?? null,
    contact_address_en: row?.contact_address_en ?? null,
    contact_address_am: row?.contact_address_am ?? null,
    updated_at: row?.updated_at || null,
  };
}

const getPublicBranding = async (req, res) => {
  try {
    const row = await SystemBranding.findByPk(BRANDING_ROW_ID, {
      include: BRANDING_INCLUDE,
    });
    if (!row) {
      return res.status(200).json({
        success: true,
        data: formatBrandingPayload(null),
      });
    }
    return res.status(200).json({
      success: true,
      data: formatBrandingPayload(row),
    });
  } catch (error) {
    console.error("getPublicBranding", error);
    return res.status(500).json({
      success: false,
      message: "Could not load branding",
    });
  }
};

const updateBranding = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      primary_hex,
      accent_hex,
      logo_attachment_id,
      hero_image_attachment_id,
      system_name_en,
      system_name_am,
      hero_tagline_en,
      hero_tagline_am,
      hero_badge_en,
      hero_badge_am,
      hero_description_en,
      hero_description_am,
    } = body;

    if (primary_hex != null && !HEX_RE.test(String(primary_hex).trim())) {
      return res.status(400).json({
        success: false,
        message: "primary_hex must be a #RRGGBB value",
      });
    }
    if (accent_hex != null && !HEX_RE.test(String(accent_hex).trim())) {
      return res.status(400).json({
        success: false,
        message: "accent_hex must be a #RRGGBB value",
      });
    }

    if (body.contact_email != null && String(body.contact_email).trim() !== "") {
      if (!EMAIL_RE.test(String(body.contact_email).trim())) {
        return res.status(400).json({
          success: false,
          message: "contact_email must be a valid email address",
        });
      }
    }

    let row = await SystemBranding.findByPk(BRANDING_ROW_ID);
    if (!row) {
      row = await SystemBranding.create({
        branding_id: BRANDING_ROW_ID,
        primary_hex: "#d4af37",
        accent_hex: "#000000",
        logo_attachment_id: null,
        updated_at: new Date(),
      });
    }

    const patch = { updated_at: new Date() };
    if (primary_hex != null) patch.primary_hex = String(primary_hex).trim();
    if (accent_hex != null) patch.accent_hex = String(accent_hex).trim();
    if (logo_attachment_id !== undefined) {
      if (logo_attachment_id === null || logo_attachment_id === "") {
        patch.logo_attachment_id = null;
      } else {
        const att = await Attachment.findByPk(logo_attachment_id);
        if (!att) {
          return res.status(400).json({
            success: false,
            message: "logo_attachment_id not found",
          });
        }
        patch.logo_attachment_id = logo_attachment_id;
      }
    }
    if (hero_image_attachment_id !== undefined) {
      if (hero_image_attachment_id === null || hero_image_attachment_id === "") {
        patch.hero_image_attachment_id = null;
      } else {
        const att = await Attachment.findByPk(hero_image_attachment_id);
        if (!att) {
          return res.status(400).json({
            success: false,
            message: "hero_image_attachment_id not found",
          });
        }
        patch.hero_image_attachment_id = hero_image_attachment_id;
      }
    }

    const textKeys = [
      "system_name_en",
      "system_name_am",
      "hero_tagline_en",
      "hero_tagline_am",
      "hero_badge_en",
      "hero_badge_am",
      "hero_description_en",
      "hero_description_am",
      "contact_email",
      "contact_phone",
      "contact_address_en",
      "contact_address_am",
    ];
    for (const key of textKeys) {
      if (body[key] !== undefined) {
        patch[key] = sanitizeText(body[key]);
      }
    }

    await row.update(patch);

    const fresh = await SystemBranding.findByPk(BRANDING_ROW_ID, {
      include: BRANDING_INCLUDE,
    });

    return res.status(200).json({
      success: true,
      message: "Branding updated",
      data: formatBrandingPayload(fresh),
    });
  } catch (error) {
    console.error("updateBranding", error);
    return res.status(500).json({
      success: false,
      message: "Could not update branding",
    });
  }
};

module.exports = {
  getPublicBranding,
  updateBranding,
};
