"use strict";

const {
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationCard,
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
 * List all registration forms with search, filter, counts
 */
exports.listForms = async (req, res) => {
  try {
    const {
      search = "",
      status,
      category,
      page = 1,
      limit = 10,
      sortBy = "created_at",
      sortOrder = "DESC",
    } = req.query;

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const where = {};

    if (status) {
      where.status = status;
    }
    if (category) {
      where.category = category;
    }
    if (search.trim()) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search.trim()}%` } },
        { slug: { [Op.iLike]: `%${search.trim()}%` } },
        { description: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows: forms, count: total } = await RegistrationForm.findAndCountAll({
      where,
      limit: parseInt(limit, 10),
      offset,
      order: [[sortBy, sortOrder.toUpperCase()]],
      include: [
        {
          model: RegistrationFormVersion,
          as: "currentVersion",
          attributes: ["id", "version_number", "schema_definition", "published_at", "created_at"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "full_name", "email"],
        },
        {
          model: RegistrationCard,
          as: "cards",
          attributes: ["id", "title", "slug", "status"],
        },
      ],
      distinct: true,
    });

    // Augment with field count & submission counts
    const formsWithCounts = forms.map((form) => {
      const plain = form.toJSON();
      let fieldCount = 0;
      if (plain.currentVersion?.schema_definition) {
        const schema = plain.currentVersion.schema_definition;
        if (Array.isArray(schema.fields)) {
          fieldCount += schema.fields.length;
        }
        if (Array.isArray(schema.sections)) {
          for (const s of schema.sections) {
            if (Array.isArray(s.fields)) {
              fieldCount += s.fields.length;
            }
          }
        }
      }
      return {
        ...plain,
        field_count: fieldCount,
        card_count: plain.cards?.length || 0,
      };
    });

    return res.status(200).json({
      success: true,
      data: formsWithCounts,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("listForms error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list registration forms",
      error: error.message,
    });
  }
};

/**
 * Get form by ID with versions and assigned cards
 */
exports.getFormById = async (req, res) => {
  try {
    const { id } = req.params;

    const form = await RegistrationForm.findByPk(id, {
      include: [
        {
          model: RegistrationFormVersion,
          as: "versions",
          order: [["version_number", "DESC"]],
          include: [
            {
              model: User,
              as: "creator",
              attributes: ["user_id", "full_name", "email"],
            },
          ],
        },
        {
          model: RegistrationFormVersion,
          as: "currentVersion",
        },
        {
          model: User,
          as: "creator",
          attributes: ["user_id", "full_name", "email"],
        },
        {
          model: RegistrationCard,
          as: "cards",
          attributes: ["id", "title", "slug", "status", "icon"],
        },
      ],
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Registration form not found",
      });
    }

    const plain = form.toJSON();
    const submissionCount = await Registration.count({ where: { form_id: id } });

    return res.status(200).json({
      success: true,
      data: {
        ...plain,
        submission_count: submissionCount,
      },
    });
  } catch (error) {
    console.error("getFormById error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve registration form",
      error: error.message,
    });
  }
};

/**
 * Create a new registration form + initial schema version
 */
exports.createForm = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      title,
      slug,
      description,
      category = "General",
      status = "DRAFT",
      schema_definition = { sections: [], fields: [] },
    } = req.body;

    if (!title || !title.trim()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Form title is required",
      });
    }

    let formSlug = slug ? slugify(slug) : slugify(title);
    // Ensure slug uniqueness
    let existing = await RegistrationForm.findOne({ where: { slug: formSlug }, transaction });
    if (existing) {
      formSlug = `${formSlug}-${Date.now().toString().slice(-4)}`;
    }

    const newForm = await RegistrationForm.create(
      {
        title: title.trim(),
        slug: formSlug,
        description,
        category,
        status: status || "DRAFT",
        created_by: req.user?.user_id || null,
        updated_by: req.user?.user_id || null,
      },
      { transaction }
    );

    const initialVersion = await RegistrationFormVersion.create(
      {
        form_id: newForm.id,
        version_number: 1,
        schema_definition: schema_definition || { sections: [], fields: [] },
        changelog: "Initial form creation",
        is_active: true,
        published_at: status === "ACTIVE" ? new Date() : null,
        created_by: req.user?.user_id || null,
      },
      { transaction }
    );

    await newForm.update(
      { current_version_id: initialVersion.id },
      { transaction }
    );

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Registration form created successfully",
      data: {
        ...newForm.toJSON(),
        currentVersion: initialVersion,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error("createForm error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create registration form",
      error: error.message,
    });
  }
};

/**
 * Update form metadata (title, slug, description, category)
 */
exports.updateForm = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, slug, description, category, status } = req.body;

    const form = await RegistrationForm.findByPk(id);
    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Registration form not found",
      });
    }

    const updates = {
      updated_by: req.user?.user_id || null,
    };
    if (title) updates.title = title.trim();
    if (description !== undefined) updates.description = description;
    if (category) updates.category = category;
    if (status) updates.status = status;

    if (slug && slug.trim() !== form.slug) {
      const newSlug = slugify(slug);
      const existing = await RegistrationForm.findOne({
        where: { slug: newSlug, id: { [Op.ne]: id } },
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "A form with this slug already exists",
        });
      }
      updates.slug = newSlug;
    }

    await form.update(updates);

    return res.status(200).json({
      success: true,
      message: "Form updated successfully",
      data: form,
    });
  } catch (error) {
    console.error("updateForm error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update registration form",
      error: error.message,
    });
  }
};

/**
 * Update form schema / designer layout.
 * If form is DRAFT and has no submissions, update current version in-place.
 * If form is ACTIVE or has submissions or createNewVersion=true, automatically creates a new version!
 */
exports.updateFormSchema = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { schema_definition, changelog, force_new_version } = req.body;

    if (!schema_definition) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Schema definition is required",
      });
    }

    const form = await RegistrationForm.findByPk(id, {
      include: [{ model: RegistrationFormVersion, as: "currentVersion" }],
      transaction,
    });

    if (!form) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Registration form not found",
      });
    }

    // Check if form already has submissions
    const submissionCount = await Registration.count({
      where: { form_id: id },
      transaction,
    });

    const isDraft = form.status === "DRAFT";
    const shouldCreateNewVersion =
      force_new_version === true ||
      !isDraft ||
      submissionCount > 0 ||
      !form.current_version_id;

    let targetVersion;

    if (shouldCreateNewVersion) {
      const previousVersionId = form.current_version_id;

      // Find highest version number
      const highestVersion = await RegistrationFormVersion.max("version_number", {
        where: { form_id: id },
        transaction,
      });
      const nextVersionNum = (highestVersion || 0) + 1;

      targetVersion = await RegistrationFormVersion.create(
        {
          form_id: id,
          version_number: nextVersionNum,
          schema_definition,
          changelog: changelog || `Version ${nextVersionNum} updated`,
          is_active: true,
          published_at: form.status === "ACTIVE" ? new Date() : null,
          created_by: req.user?.user_id || null,
        },
        { transaction }
      );

      await form.update(
        {
          current_version_id: targetVersion.id,
          updated_by: req.user?.user_id || null,
        },
        { transaction }
      );

      // Update assigned cards to use the new version if update_assigned_cards is true (default)
      if (req.body.update_assigned_cards !== false) {
        await RegistrationCard.update(
          { assigned_form_version_id: targetVersion.id },
          {
            where: { form_id: id },
            transaction,
          }
        );
      }
    } else {
      // Update existing draft version in place
      targetVersion = await RegistrationFormVersion.findByPk(form.current_version_id, { transaction });
      if (targetVersion) {
        await targetVersion.update(
          {
            schema_definition,
            changelog: changelog || targetVersion.changelog,
          },
          { transaction }
        );
      } else {
        targetVersion = await RegistrationFormVersion.create(
          {
            form_id: id,
            version_number: 1,
            schema_definition,
            changelog: changelog || "Initial schema",
            is_active: true,
            created_by: req.user?.user_id || null,
          },
          { transaction }
        );
        await form.update({ current_version_id: targetVersion.id }, { transaction });
      }

      await form.update({ updated_by: req.user?.user_id || null }, { transaction });
    }

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: shouldCreateNewVersion
        ? `New form version ${targetVersion.version_number} created and assigned`
        : "Form schema updated successfully",
      data: {
        form_id: form.id,
        current_version_id: targetVersion.id,
        version_number: targetVersion.version_number,
        schema_definition: targetVersion.schema_definition,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error("updateFormSchema error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update form schema",
      error: error.message,
    });
  }
};

/**
 * Duplicate a registration form
 */
exports.duplicateForm = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    const sourceForm = await RegistrationForm.findByPk(id, {
      include: [{ model: RegistrationFormVersion, as: "currentVersion" }],
      transaction,
    });

    if (!sourceForm) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Source form not found",
      });
    }

    const newTitle = `${sourceForm.title} (Copy)`;
    let newSlug = slugify(newTitle);
    const existing = await RegistrationForm.findOne({ where: { slug: newSlug }, transaction });
    if (existing) {
      newSlug = `${newSlug}-${Date.now().toString().slice(-4)}`;
    }

    const duplicatedForm = await RegistrationForm.create(
      {
        title: newTitle,
        slug: newSlug,
        description: sourceForm.description,
        category: sourceForm.category,
        status: "DRAFT",
        created_by: req.user?.user_id || null,
        updated_by: req.user?.user_id || null,
      },
      { transaction }
    );

    const initialVersion = await RegistrationFormVersion.create(
      {
        form_id: duplicatedForm.id,
        version_number: 1,
        schema_definition: sourceForm.currentVersion?.schema_definition || { sections: [], fields: [] },
        changelog: `Duplicated from ${sourceForm.title}`,
        is_active: true,
        created_by: req.user?.user_id || null,
      },
      { transaction }
    );

    await duplicatedForm.update(
      { current_version_id: initialVersion.id },
      { transaction }
    );

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Form duplicated successfully",
      data: duplicatedForm,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("duplicateForm error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to duplicate registration form",
      error: error.message,
    });
  }
};

/**
 * Change status (DRAFT, ACTIVE, ARCHIVED)
 */
exports.updateFormStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["DRAFT", "ACTIVE", "ARCHIVED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const form = await RegistrationForm.findByPk(id, {
      include: [{ model: RegistrationFormVersion, as: "currentVersion" }],
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Registration form not found",
      });
    }

    if (status === "ACTIVE" && form.currentVersion) {
      await form.currentVersion.update({
        published_at: form.currentVersion.published_at || new Date(),
      });
    }

    await form.update({
      status,
      updated_by: req.user?.user_id || null,
    });

    return res.status(200).json({
      success: true,
      message: `Form status updated to ${status}`,
      data: form,
    });
  } catch (error) {
    console.error("updateFormStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update form status",
      error: error.message,
    });
  }
};

/**
 * Archive form
 */
exports.archiveForm = async (req, res) => {
  try {
    const { id } = req.params;

    const form = await RegistrationForm.findByPk(id);
    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Registration form not found",
      });
    }

    await form.update({
      status: "ARCHIVED",
      updated_by: req.user?.user_id || null,
    });

    return res.status(200).json({
      success: true,
      message: "Form archived successfully",
    });
  } catch (error) {
    console.error("archiveForm error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to archive registration form",
      error: error.message,
    });
  }
};
