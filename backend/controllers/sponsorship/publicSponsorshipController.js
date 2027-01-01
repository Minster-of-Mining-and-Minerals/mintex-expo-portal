"use strict";

const {
  SponsorshipLevel,
  SponsorshipBenefit,
  Registration,
  CompanyExhibitionProfile,
} = require("../../models");
const { Op } = require("sequelize");

function calculateLevelAvailability(level, applicationCount = 0) {
  const now = new Date();

  if (level.opening_date && new Date(level.opening_date) > now) {
    return {
      status: "COMING_SOON",
      label: "Opening Soon",
      is_open: false,
      remaining_capacity: level.capacity ? Math.max(0, level.capacity - applicationCount) : null,
    };
  }

  if (level.closing_date && new Date(level.closing_date) < now) {
    return {
      status: "CLOSED",
      label: "Registration Closed",
      is_open: false,
      remaining_capacity: level.capacity ? Math.max(0, level.capacity - applicationCount) : null,
    };
  }

  if (level.capacity && applicationCount >= level.capacity) {
    return {
      status: "SOLD_OUT",
      label: "Sold Out",
      is_open: false,
      remaining_capacity: 0,
    };
  }

  return {
    status: "AVAILABLE",
    label: "Available",
    is_open: true,
    remaining_capacity: level.capacity ? Math.max(0, level.capacity - applicationCount) : null,
  };
}

/**
 * Get all published sponsorship levels for the public Sponsorship page
 */
exports.getPublicLevels = async (req, res) => {
  try {
    const levels = await SponsorshipLevel.findAll({
      where: { status: "PUBLISHED" },
      order: [
        ["display_order", "ASC"],
        ["amount", "DESC"],
        ["created_at", "ASC"],
      ],
      include: [
        {
          model: SponsorshipBenefit,
          as: "benefits",
          attributes: ["id", "title", "description", "icon", "display_order"],
        },
      ],
    });

    const publicLevels = await Promise.all(
      levels.map(async (level) => {
        const plain = level.toJSON();

        // Sort benefits by display_order
        if (Array.isArray(plain.benefits)) {
          plain.benefits.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
        }

        // Count confirmed/active registrations for capacity check
        const applicationCount = await Registration.count({
          where: {
            sponsorship_level_id: level.id,
            status: { [Op.notIn]: ["CANCELLED", "REJECTED"] },
          },
        });

        const availability = calculateLevelAvailability(plain, applicationCount);

        return {
          id: plain.id,
          name: plain.name,
          slug: plain.slug,
          description: plain.description,
          detailed_description: plain.detailed_description,
          icon: plain.icon,
          badge_text: plain.badge_text,
          color_scheme: plain.color_scheme,
          amount: parseFloat(plain.amount) || 0,
          currency: plain.currency || "ETB",
          payment_terms: plain.payment_terms,
          deposit_amount: parseFloat(plain.deposit_amount) || 0,
          display_order: plain.display_order,
          is_featured: plain.is_featured,
          opening_date: plain.opening_date,
          closing_date: plain.closing_date,
          capacity: plain.capacity,
          availability,
          application_count: applicationCount,
          benefits: plain.benefits || [],
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: publicLevels,
    });
  } catch (error) {
    console.error("getPublicLevels error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve public sponsorship levels",
      error: error.message,
    });
  }
};

/**
 * Get a single published sponsorship level by slug or ID
 */
exports.getPublicLevelBySlug = async (req, res) => {
  try {
    const { identifier } = req.params;

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        identifier
      );

    const whereClause = {
      status: "PUBLISHED",
      ...(isUuid ? { id: identifier } : { slug: identifier }),
    };

    const level = await SponsorshipLevel.findOne({
      where: whereClause,
      include: [
        {
          model: SponsorshipBenefit,
          as: "benefits",
          attributes: ["id", "title", "description", "icon", "display_order"],
        },
      ],
    });

    if (!level) {
      return res.status(404).json({
        success: false,
        message: "Sponsorship level not found or not published",
      });
    }

    const plain = level.toJSON();
    if (Array.isArray(plain.benefits)) {
      plain.benefits.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }

    const applicationCount = await Registration.count({
      where: {
        sponsorship_level_id: level.id,
        status: { [Op.notIn]: ["CANCELLED", "REJECTED"] },
      },
    });

    const availability = calculateLevelAvailability(plain, applicationCount);

    return res.status(200).json({
      success: true,
      data: {
        id: plain.id,
        name: plain.name,
        slug: plain.slug,
        description: plain.description,
        detailed_description: plain.detailed_description,
        icon: plain.icon,
        badge_text: plain.badge_text,
        color_scheme: plain.color_scheme,
        amount: parseFloat(plain.amount) || 0,
        currency: plain.currency || "ETB",
        payment_terms: plain.payment_terms,
        deposit_amount: parseFloat(plain.deposit_amount) || 0,
        display_order: plain.display_order,
        is_featured: plain.is_featured,
        opening_date: plain.opening_date,
        closing_date: plain.closing_date,
        capacity: plain.capacity,
        availability,
        application_count: applicationCount,
        benefits: plain.benefits || [],
      },
    });
  } catch (error) {
    console.error("getPublicLevelBySlug error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sponsorship level",
      error: error.message,
    });
  }
};


/**
 * GET /api/public/sponsorship/sponsors
 * Approved sponsors for the public site, grouped by sponsorship level.
 * Only company-level data is exposed (name, logo, website) — never the applicant's
 * personal name, email or phone. Applications without a company name are left out.
 */
exports.getPublicSponsors = async (req, res) => {
  try {
    const rows = await Registration.findAll({
      where: { status: "APPROVED", sponsorship_level_id: { [Op.ne]: null } },
      attributes: ["id", "applicant_company", "sponsorship_level_id", "reviewed_at", "submitted_at"],
      include: [
        {
          model: SponsorshipLevel,
          as: "sponsorshipLevel",
          attributes: ["id", "name", "slug", "badge_text", "color_scheme", "display_order", "amount"],
          required: true,
        },
        {
          model: CompanyExhibitionProfile,
          as: "exhibitionProfile",
          attributes: ["company_name", "slug", "logo_url", "website", "publication_status"],
          required: false,
        },
      ],
      order: [["submitted_at", "ASC"]],
    });

    const tiers = new Map();
    for (const r of rows) {
      const profile = r.exhibitionProfile;
      const name = (profile?.company_name || r.applicant_company || "").trim();
      if (!name) continue;
      const level = r.sponsorshipLevel;
      if (!tiers.has(level.id)) {
        tiers.set(level.id, {
          level: {
            id: level.id,
            name: level.name,
            slug: level.slug,
            badge_text: level.badge_text,
            color_scheme: level.color_scheme,
            display_order: level.display_order,
            amount: level.amount,
          },
          sponsors: [],
        });
      }
      const approvedProfile = profile && profile.publication_status === "APPROVED";
      tiers.get(level.id).sponsors.push({
        id: r.id,
        name,
        logo_url: approvedProfile ? profile.logo_url || null : null,
        website: approvedProfile ? profile.website || null : null,
        exhibitor_slug: approvedProfile ? profile.slug || null : null,
      });
    }

    const data = [...tiers.values()].sort(
      (a, b) =>
        (a.level.display_order ?? 0) - (b.level.display_order ?? 0) ||
        Number(b.level.amount || 0) - Number(a.level.amount || 0)
    );
    data.forEach((t) => delete t.level.amount);

    return res.status(200).json({
      success: true,
      data,
      total: data.reduce((n, t) => n + t.sponsors.length, 0),
    });
  } catch (error) {
    console.error("getPublicSponsors error:", error);
    return res.status(500).json({ success: false, message: "Could not load sponsors" });
  }
};
