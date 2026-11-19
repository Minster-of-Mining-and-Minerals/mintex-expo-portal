"use strict";

const {
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
  Registration,
  User,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * List registration cards with form details and submission stats
 */
exports.listCards = async (req, res) => {
  try {
    const {
      search = "",
      status,
      page = 1,
      limit = 20,
      sortBy = "display_order",
      sortOrder = "ASC",
    } = req.query;

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const where = {};

    if (status) {
      where.status = status;
    }
    if (search.trim()) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search.trim()}%` } },
        { slug: { [Op.iLike]: `%${search.trim()}%` } },
        { short_description: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows: cards, count: total } = await RegistrationCard.findAndCountAll({
      where,
      limit: parseInt(limit, 10),
      offset,
      order: [
        [sortBy, sortOrder.toUpperCase()],
        ["created_at", "DESC"],
      ],
      include: [
        {
          model: RegistrationForm,
          as: "form",
          attributes: ["id", "title", "slug", "status", "category", "current_version_id"],
          include: [
            {
              model: RegistrationFormVersion,
              as: "currentVersion",
              attributes: ["id", "version_number", "published_at"],
            },
          ],
        },
        {
          model: RegistrationFormVersion,
          as: "assignedVersion",
          attributes: ["id", "version_number", "published_at"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "full_name", "email"],
        },
      ],
      distinct: true,
    });

    // Augment with submission count
    const augmentedCards = await Promise.all(
      cards.map(async (card) => {
        const plain = card.toJSON();
        const submissionCount = await Registration.count({
          where: { registration_card_id: card.id },
        });
        return {
          ...plain,
          submission_count: submissionCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: augmentedCards,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("listCards error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list registration cards",
      error: error.message,
    });
  }
};

/**
 * Get card by ID
 */
exports.getCardById = async (req, res) => {
  try {
    const { id } = req.params;

    const card = await RegistrationCard.findByPk(id, {
      include: [
        {
          model: RegistrationForm,
          as: "form",
          include: [
            {
              model: RegistrationFormVersion,
              as: "versions",
              attributes: ["id", "version_number", "published_at", "created_at"],
            },
            {
              model: RegistrationFormVersion,
              as: "currentVersion",
            },
          ],
        },
        {
          model: RegistrationFormVersion,
          as: "assignedVersion",
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "full_name", "email"],
        },
      ],
    });

    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Registration card not found",
      });
    }

    const plain = card.toJSON();
    const submissionCount = await Registration.count({
      where: { registration_card_id: id },
    });

    return res.status(200).json({
      success: true,
      data: {
        ...plain,
        submission_count: submissionCount,
      },
    });
  } catch (error) {
    console.error("getCardById error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve registration card",
      error: error.message,
    });
  }
};

/**
 * Validate publishing readiness for a card
 */
async function validateCardForPublishing(cardData, formId, versionId) {
  if (!formId) {
    throw new Error("Cannot publish a registration card without an assigned registration form.");
  }

  const form = await RegistrationForm.findByPk(formId, {
    include: [{ model: RegistrationFormVersion, as: "currentVersion" }],
  });

  if (!form) {
    throw new Error("Assigned registration form not found.");
  }

  if (form.status !== "ACTIVE") {
    throw new Error("Cannot publish card: The assigned registration form is not ACTIVE. Please activate the form first.");
  }

  if (cardData.opening_date && cardData.closing_date) {
    const openTime = new Date(cardData.opening_date).getTime();
    const closeTime = new Date(cardData.closing_date).getTime();
    if (closeTime <= openTime) {
      throw new Error("Registration closing date must be after opening date.");
    }
  }

  return form;
}

/**
 * Create a registration card
 */
exports.createCard = async (req, res) => {
  try {
    const {
      title,
      slug,
      short_description,
      detailed_description,
      icon = "ClipboardList",
      image_url,
      badge_text,
      form_id,
      assigned_form_version_id,
      opening_date,
      closing_date,
      capacity,
      display_order = 0,
      status = "DRAFT",
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Card title is required",
      });
    }

    let cardSlug = slug ? slugify(slug) : slugify(title);
    const existing = await RegistrationCard.findOne({ where: { slug: cardSlug } });
    if (existing) {
      cardSlug = `${cardSlug}-${Date.now().toString().slice(-4)}`;
    }

    let resolvedVersionId = assigned_form_version_id;

    // Validate publishing requirements if creating as PUBLISHED
    if (status === "PUBLISHED") {
      const assignedForm = await validateCardForPublishing(
        { opening_date, closing_date },
        form_id,
        assigned_form_version_id
      );
      if (!resolvedVersionId && assignedForm.current_version_id) {
        resolvedVersionId = assignedForm.current_version_id;
      }
    } else if (form_id && !resolvedVersionId) {
      const assignedForm = await RegistrationForm.findByPk(form_id);
      if (assignedForm?.current_version_id) {
        resolvedVersionId = assignedForm.current_version_id;
      }
    }

    const card = await RegistrationCard.create({
      title: title.trim(),
      slug: cardSlug,
      short_description,
      detailed_description,
      icon: icon || "ClipboardList",
      image_url,
      badge_text,
      form_id: form_id || null,
      assigned_form_version_id: resolvedVersionId || null,
      opening_date: opening_date || null,
      closing_date: closing_date || null,
      capacity: capacity ? parseInt(capacity, 10) : null,
      display_order: parseInt(display_order, 10) || 0,
      status: status || "DRAFT",
      created_by: req.user?.user_id || null,
    });

    return res.status(201).json({
      success: true,
      message: "Registration card created successfully",
      data: card,
    });
  } catch (error) {
    console.error("createCard error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create registration card",
    });
  }
};

/**
 * Update registration card
 */
exports.updateCard = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      short_description,
      detailed_description,
      icon,
      image_url,
      badge_text,
      form_id,
      assigned_form_version_id,
      opening_date,
      closing_date,
      capacity,
      display_order,
      status,
    } = req.body;

    const card = await RegistrationCard.findByPk(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Registration card not found",
      });
    }

    const targetFormId = form_id !== undefined ? form_id : card.form_id;
    const targetStatus = status !== undefined ? status : card.status;
    let resolvedVersionId = assigned_form_version_id !== undefined ? assigned_form_version_id : card.assigned_form_version_id;

    if (targetStatus === "PUBLISHED") {
      const assignedForm = await validateCardForPublishing(
        {
          opening_date: opening_date !== undefined ? opening_date : card.opening_date,
          closing_date: closing_date !== undefined ? closing_date : card.closing_date,
        },
        targetFormId,
        resolvedVersionId
      );
      if (!resolvedVersionId && assignedForm.current_version_id) {
        resolvedVersionId = assignedForm.current_version_id;
      }
    }

    const updates = {};
    if (title) updates.title = title.trim();
    if (short_description !== undefined) updates.short_description = short_description;
    if (detailed_description !== undefined) updates.detailed_description = detailed_description;
    if (icon) updates.icon = icon;
    if (image_url !== undefined) updates.image_url = image_url;
    if (badge_text !== undefined) updates.badge_text = badge_text;
    if (form_id !== undefined) updates.form_id = form_id || null;
    if (resolvedVersionId !== undefined) updates.assigned_form_version_id = resolvedVersionId || null;
    if (opening_date !== undefined) updates.opening_date = opening_date || null;
    if (closing_date !== undefined) updates.closing_date = closing_date || null;
    if (capacity !== undefined) updates.capacity = capacity ? parseInt(capacity, 10) : null;
    if (display_order !== undefined) updates.display_order = parseInt(display_order, 10) || 0;
    if (status !== undefined) updates.status = status;

    if (slug && slug.trim() !== card.slug) {
      const newSlug = slugify(slug);
      const existing = await RegistrationCard.findOne({
        where: { slug: newSlug, id: { [Op.ne]: id } },
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "A registration card with this slug already exists",
        });
      }
      updates.slug = newSlug;
    }

    await card.update(updates);

    return res.status(200).json({
      success: true,
      message: "Registration card updated successfully",
      data: card,
    });
  } catch (error) {
    console.error("updateCard error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update registration card",
    });
  }
};

/**
 * Update card status (PUBLISHED, UNPUBLISHED, DRAFT, ARCHIVED)
 */
exports.updateCardStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const card = await RegistrationCard.findByPk(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Registration card not found",
      });
    }

    if (status === "PUBLISHED") {
      const assignedForm = await validateCardForPublishing(card, card.form_id, card.assigned_form_version_id);
      if (!card.assigned_form_version_id && assignedForm.current_version_id) {
        await card.update({ assigned_form_version_id: assignedForm.current_version_id });
      }
    }

    await card.update({ status });

    return res.status(200).json({
      success: true,
      message: `Registration card is now ${status}`,
      data: card,
    });
  } catch (error) {
    console.error("updateCardStatus error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update card status",
    });
  }
};

/**
 * Batch reorder registration cards
 */
exports.reorderCards = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { items } = req.body; // array of { id, display_order }
    if (!Array.isArray(items)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Items array is required for reordering",
      });
    }

    for (const item of items) {
      if (item.id && typeof item.display_order === "number") {
        await RegistrationCard.update(
          { display_order: item.display_order },
          { where: { id: item.id }, transaction }
        );
      }
    }

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Cards reordered successfully",
    });
  } catch (error) {
    await transaction.rollback();
    console.error("reorderCards error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reorder registration cards",
      error: error.message,
    });
  }
};

/**
 * Delete / Archive card
 */
exports.deleteCard = async (req, res) => {
  try {
    const { id } = req.params;

    const card = await RegistrationCard.findByPk(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Registration card not found",
      });
    }

    const submissionCount = await Registration.count({
      where: { registration_card_id: id },
    });

    if (submissionCount > 0) {
      // Archive instead of permanent delete to maintain historical integrity
      await card.update({ status: "ARCHIVED" });
      return res.status(200).json({
        success: true,
        message: "Registration card has submissions and was archived rather than deleted.",
      });
    }

    await card.destroy();
    return res.status(200).json({
      success: true,
      message: "Registration card deleted successfully",
    });
  } catch (error) {
    console.error("deleteCard error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete registration card",
      error: error.message,
    });
  }
};

