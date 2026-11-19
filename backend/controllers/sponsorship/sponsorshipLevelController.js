"use strict";

const {
  SponsorshipLevel,
  SponsorshipBenefit,
  Registration,
  User,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

/**
 * List all sponsorship levels (admin)
 */
exports.listLevels = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;

    const whereClause = {};
    if (status) {
      whereClause.status = status;
    } else {
      whereClause.status = { [Op.ne]: "ARCHIVED" };
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      whereClause[Op.or] = [
        { name: { [Op.iLike]: q } },
        { slug: { [Op.iLike]: q } },
        { description: { [Op.iLike]: q } },
      ];
    }

    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    const { count, rows } = await SponsorshipLevel.findAndCountAll({
      where: whereClause,
      order: [
        ["display_order", "ASC"],
        ["created_at", "DESC"],
      ],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: SponsorshipBenefit,
          as: "benefits",
          attributes: ["id", "title", "description", "icon", "display_order"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "email", "first_name", "last_name"],
        },
      ],
      distinct: true,
    });

    const levelsWithCounts = await Promise.all(
      rows.map(async (level) => {
        const plain = level.toJSON();
        const applicationCount = await Registration.count({
          where: {
            sponsorship_level_id: level.id,
            status: { [Op.notIn]: ["CANCELLED", "REJECTED"] },
          },
        });
        const totalApplications = await Registration.count({
          where: { sponsorship_level_id: level.id },
        });

        if (Array.isArray(plain.benefits)) {
          plain.benefits.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
        }

        return {
          ...plain,
          amount: parseFloat(plain.amount) || 0,
          deposit_amount: parseFloat(plain.deposit_amount) || 0,
          active_application_count: applicationCount,
          total_application_count: totalApplications,
          benefits_count: plain.benefits?.length || 0,
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: levelsWithCounts,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("listLevels error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list sponsorship levels",
      error: error.message,
    });
  }
};

/**
 * Get single sponsorship level by ID
 */
exports.getLevelById = async (req, res) => {
  try {
    const { id } = req.params;

    const level = await SponsorshipLevel.findByPk(id, {
      include: [
        {
          model: SponsorshipBenefit,
          as: "benefits",
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "email", "first_name", "last_name"],
        },
        {
          model: User,
          as: "updater",
          attributes: ["user_id", "email", "first_name", "last_name"],
        },
      ],
    });

    if (!level) {
      return res.status(404).json({
        success: false,
        message: "Sponsorship level not found",
      });
    }

    const plain = level.toJSON();
    if (Array.isArray(plain.benefits)) {
      plain.benefits.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }

    const applicationCount = await Registration.count({
      where: { sponsorship_level_id: level.id },
    });

    return res.status(200).json({
      success: true,
      data: {
        ...plain,
        amount: parseFloat(plain.amount) || 0,
        deposit_amount: parseFloat(plain.deposit_amount) || 0,
        application_count: applicationCount,
      },
    });
  } catch (error) {
    console.error("getLevelById error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sponsorship level",
      error: error.message,
    });
  }
};

/**
 * Create a new sponsorship level
 */
exports.createLevel = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      name,
      slug: customSlug,
      description,
      detailed_description,
      icon = "Award",
      badge_text,
      color_scheme = "gold",
      amount = 0,
      currency = "ETB",
      payment_terms,
      deposit_amount = 0,
      display_order,
      is_featured = false,
      status = "DRAFT",
      opening_date,
      closing_date,
      capacity,
      benefits = [],
    } = req.body;

    if (!name || !name.trim()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Sponsorship level name is required",
      });
    }

    // Determine unique slug
    let baseSlug = generateSlug(customSlug || name);
    let finalSlug = baseSlug;
    let counter = 1;
    while (await SponsorshipLevel.findOne({ where: { slug: finalSlug }, transaction })) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    // Determine display order if not provided
    let finalOrder = display_order;
    if (finalOrder === undefined || finalOrder === null) {
      const maxOrder = await SponsorshipLevel.max("display_order", { transaction });
      finalOrder = (maxOrder || 0) + 1;
    }

    const level = await SponsorshipLevel.create(
      {
        name: name.trim(),
        slug: finalSlug,
        description: description?.trim() || null,
        detailed_description: detailed_description?.trim() || null,
        icon,
        badge_text: badge_text?.trim() || null,
        color_scheme,
        amount: parseFloat(amount) || 0,
        currency: currency.toUpperCase(),
        payment_terms: payment_terms?.trim() || null,
        deposit_amount: parseFloat(deposit_amount) || 0,
        display_order: finalOrder,
        is_featured: !!is_featured,
        status: ["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].includes(status) ? status : "DRAFT",
        opening_date: opening_date || null,
        closing_date: closing_date || null,
        capacity: capacity ? parseInt(capacity) : null,
        created_by: req.user?.user_id || null,
        updated_by: req.user?.user_id || null,
      },
      { transaction }
    );

    // Create benefits
    if (Array.isArray(benefits) && benefits.length > 0) {
      const benefitRecords = benefits.map((b, idx) => ({
        sponsorship_level_id: level.id,
        title: typeof b === "string" ? b.trim() : b.title?.trim(),
        description: b.description?.trim() || null,
        icon: b.icon || null,
        display_order: b.display_order !== undefined ? b.display_order : idx + 1,
      })).filter((b) => !!b.title);

      if (benefitRecords.length > 0) {
        await SponsorshipBenefit.bulkCreate(benefitRecords, { transaction });
      }
    }

    await transaction.commit();

    // Fetch complete created level
    const completeLevel = await SponsorshipLevel.findByPk(level.id, {
      include: [{ model: SponsorshipBenefit, as: "benefits" }],
    });

    return res.status(201).json({
      success: true,
      message: "Sponsorship level created successfully",
      data: completeLevel,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("createLevel error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create sponsorship level",
      error: error.message,
    });
  }
};

/**
 * Update an existing sponsorship level
 */
exports.updateLevel = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      name,
      slug: customSlug,
      description,
      detailed_description,
      icon,
      badge_text,
      color_scheme,
      amount,
      currency,
      payment_terms,
      deposit_amount,
      display_order,
      is_featured,
      status,
      opening_date,
      closing_date,
      capacity,
      benefits,
    } = req.body;

    const level = await SponsorshipLevel.findByPk(id, { transaction });
    if (!level) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Sponsorship level not found",
      });
    }

    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description?.trim() || null;
    if (detailed_description !== undefined) updates.detailed_description = detailed_description?.trim() || null;
    if (icon !== undefined) updates.icon = icon;
    if (badge_text !== undefined) updates.badge_text = badge_text?.trim() || null;
    if (color_scheme !== undefined) updates.color_scheme = color_scheme;
    if (amount !== undefined) updates.amount = parseFloat(amount) || 0;
    if (currency !== undefined) updates.currency = currency.toUpperCase();
    if (payment_terms !== undefined) updates.payment_terms = payment_terms?.trim() || null;
    if (deposit_amount !== undefined) updates.deposit_amount = parseFloat(deposit_amount) || 0;
    if (display_order !== undefined) updates.display_order = parseInt(display_order);
    if (is_featured !== undefined) updates.is_featured = !!is_featured;
    if (status && ["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].includes(status)) {
      updates.status = status;
    }
    if (opening_date !== undefined) updates.opening_date = opening_date || null;
    if (closing_date !== undefined) updates.closing_date = closing_date || null;
    if (capacity !== undefined) updates.capacity = capacity ? parseInt(capacity) : null;
    updates.updated_by = req.user?.user_id || null;

    if (customSlug && customSlug.trim() && customSlug.trim() !== level.slug) {
      let baseSlug = generateSlug(customSlug);
      let finalSlug = baseSlug;
      let counter = 1;
      while (
        await SponsorshipLevel.findOne({
          where: { slug: finalSlug, id: { [Op.ne]: id } },
          transaction,
        })
      ) {
        finalSlug = `${baseSlug}-${counter++}`;
      }
      updates.slug = finalSlug;
    }

    await level.update(updates, { transaction });

    // Sync benefits if provided
    if (Array.isArray(benefits)) {
      await SponsorshipBenefit.destroy({
        where: { sponsorship_level_id: id },
        transaction,
      });

      const benefitRecords = benefits.map((b, idx) => ({
        sponsorship_level_id: id,
        title: typeof b === "string" ? b.trim() : b.title?.trim(),
        description: b.description?.trim() || null,
        icon: b.icon || null,
        display_order: b.display_order !== undefined ? b.display_order : idx + 1,
      })).filter((b) => !!b.title);

      if (benefitRecords.length > 0) {
        await SponsorshipBenefit.bulkCreate(benefitRecords, { transaction });
      }
    }

    await transaction.commit();

    const completeLevel = await SponsorshipLevel.findByPk(id, {
      include: [{ model: SponsorshipBenefit, as: "benefits" }],
    });

    return res.status(200).json({
      success: true,
      message: "Sponsorship level updated successfully",
      data: completeLevel,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("updateLevel error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update sponsorship level",
      error: error.message,
    });
  }
};

/**
 * Update publication status (publish, unpublish, archive)
 */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const level = await SponsorshipLevel.findByPk(id);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: "Sponsorship level not found",
      });
    }

    await level.update({
      status,
      updated_by: req.user?.user_id || null,
    });

    return res.status(200).json({
      success: true,
      message: `Sponsorship level status updated to ${status}`,
      data: level,
    });
  } catch (error) {
    console.error("updateStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update status",
      error: error.message,
    });
  }
};

/**
 * Duplicate a sponsorship level
 */
exports.duplicateLevel = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    const source = await SponsorshipLevel.findByPk(id, {
      include: [{ model: SponsorshipBenefit, as: "benefits" }],
      transaction,
    });

    if (!source) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Source sponsorship level not found",
      });
    }

    const sourcePlain = source.toJSON();
    let newName = `${sourcePlain.name} (Copy)`;
    let baseSlug = generateSlug(newName);
    let finalSlug = baseSlug;
    let counter = 1;
    while (await SponsorshipLevel.findOne({ where: { slug: finalSlug }, transaction })) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const maxOrder = await SponsorshipLevel.max("display_order", { transaction });

    const newLevel = await SponsorshipLevel.create(
      {
        name: newName,
        slug: finalSlug,
        description: sourcePlain.description,
        detailed_description: sourcePlain.detailed_description,
        icon: sourcePlain.icon,
        badge_text: sourcePlain.badge_text,
        color_scheme: sourcePlain.color_scheme,
        amount: sourcePlain.amount,
        currency: sourcePlain.currency,
        payment_terms: sourcePlain.payment_terms,
        deposit_amount: sourcePlain.deposit_amount,
        display_order: (maxOrder || 0) + 1,
        is_featured: false,
        status: "DRAFT",
        opening_date: sourcePlain.opening_date,
        closing_date: sourcePlain.closing_date,
        capacity: sourcePlain.capacity,
        created_by: req.user?.user_id || null,
        updated_by: req.user?.user_id || null,
      },
      { transaction }
    );

    if (Array.isArray(sourcePlain.benefits) && sourcePlain.benefits.length > 0) {
      const benefitClones = sourcePlain.benefits.map((b) => ({
        sponsorship_level_id: newLevel.id,
        title: b.title,
        description: b.description,
        icon: b.icon,
        display_order: b.display_order,
      }));
      await SponsorshipBenefit.bulkCreate(benefitClones, { transaction });
    }

    await transaction.commit();

    const result = await SponsorshipLevel.findByPk(newLevel.id, {
      include: [{ model: SponsorshipBenefit, as: "benefits" }],
    });

    return res.status(201).json({
      success: true,
      message: "Sponsorship level duplicated successfully",
      data: result,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("duplicateLevel error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to duplicate sponsorship level",
      error: error.message,
    });
  }
};

/**
 * Delete / Archive a sponsorship level
 */
exports.deleteLevel = async (req, res) => {
  try {
    const { id } = req.params;

    const level = await SponsorshipLevel.findByPk(id);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: "Sponsorship level not found",
      });
    }

    // Check if there are applications attached
    const appCount = await Registration.count({
      where: { sponsorship_level_id: id },
    });

    if (appCount > 0) {
      // Archive instead of deleting to preserve historical application relationships
      await level.update({
        status: "ARCHIVED",
        updated_by: req.user?.user_id || null,
      });

      return res.status(200).json({
        success: true,
        message: `Sponsorship level has ${appCount} applications. It was archived to preserve historical data.`,
        archived: true,
      });
    }

    // If no applications, delete completely
    await SponsorshipBenefit.destroy({ where: { sponsorship_level_id: id } });
    await level.destroy();

    return res.status(200).json({
      success: true,
      message: "Sponsorship level deleted successfully",
      deleted: true,
    });
  } catch (error) {
    console.error("deleteLevel error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete sponsorship level",
      error: error.message,
    });
  }
};

/**
 * Reorder sponsorship levels
 */
exports.reorderLevels = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { items = [] } = req.body;

    for (const item of items) {
      if (item.id && item.display_order !== undefined) {
        await SponsorshipLevel.update(
          { display_order: item.display_order },
          { where: { id: item.id }, transaction }
        );
      }
    }

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Sponsorship levels reordered successfully",
    });
  } catch (error) {
    await transaction.rollback();
    console.error("reorderLevels error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reorder sponsorship levels",
      error: error.message,
    });
  }
};

