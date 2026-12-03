"use strict";

const {
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
  Registration,
  RegistrationResponse,
  RegistrationFile,
  SponsorshipLevel,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");
const { validateRegistrationSubmission } = require("../../utils/formValidator");
const { generateReferenceNumber } = require("../../utils/registrationReference");
const { holdBooth, BoothSelectionError } = require("../../services/boothSelectionService");
const path = require("path");

function calculateCardAvailability(card, submissionCount = 0) {
  const now = new Date();

  if (card.opening_date && new Date(card.opening_date) > now) {
    return {
      status: "COMING_SOON",
      label: "Opening Soon",
      is_open: false,
    };
  }

  if (card.closing_date && new Date(card.closing_date) < now) {
    return {
      status: "CLOSED",
      label: "Registration Closed",
      is_open: false,
    };
  }

  if (card.capacity && submissionCount >= card.capacity) {
    return {
      status: "FULL",
      label: "Capacity Reached",
      is_open: false,
    };
  }

  return {
    status: "OPEN",
    label: "Register Now",
    is_open: true,
  };
}

/**
 * Get all published registration cards for the public About page
 */
exports.getPublicCards = async (req, res) => {
  try {
    const cards = await RegistrationCard.findAll({
      where: { status: "PUBLISHED" },
      order: [
        ["display_order", "ASC"],
        ["created_at", "ASC"],
      ],
      include: [
        {
          model: RegistrationForm,
          as: "form",
          where: { status: "ACTIVE" },
          attributes: ["id", "title", "slug", "status", "category"],
        },
      ],
    });

    const publicCards = await Promise.all(
      cards.map(async (card) => {
        const plain = card.toJSON();
        const submissionCount = await Registration.count({
          where: { registration_card_id: card.id },
        });
        const availability = calculateCardAvailability(card, submissionCount);

        return {
          id: plain.id,
          title: plain.title,
          slug: plain.slug,
          short_description: plain.short_description,
          detailed_description: plain.detailed_description,
          icon: plain.icon,
          image_url: plain.image_url,
          badge_text: plain.badge_text,
          display_order: plain.display_order,
          opening_date: plain.opening_date,
          closing_date: plain.closing_date,
          capacity: plain.capacity,
          availability,
          form: {
            title: plain.form.title,
            category: plain.form.category,
          },
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: publicCards,
    });
  } catch (error) {
    console.error("getPublicCards error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve registration cards",
      error: error.message,
    });
  }
};

/**
 * Get a published registration card and its active form definition by slug or ID
 */
exports.getPublicCardBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const card = await RegistrationCard.findOne({
      where: {
        [Op.or]: [{ slug }, { id: slug.length === 36 ? slug : null }].filter(Boolean),
        status: "PUBLISHED",
      },
      include: [
        {
          model: RegistrationForm,
          as: "form",
          include: [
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
      ],
    });

    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Registration card not found or is currently not published",
      });
    }

    if (card.form?.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "The registration form associated with this card is currently inactive",
      });
    }

    // Determine which form version to use: card's assigned version or form's current version
    const versionToUse = card.assignedVersion || card.form.currentVersion;
    if (!versionToUse) {
      return res.status(400).json({
        success: false,
        message: "Registration form configuration is not available",
      });
    }

    const submissionCount = await Registration.count({
      where: { registration_card_id: card.id },
    });
    const availability = calculateCardAvailability(card, submissionCount);

    return res.status(200).json({
      success: true,
      data: {
        id: card.id,
        title: card.title,
        slug: card.slug,
        short_description: card.short_description,
        detailed_description: card.detailed_description,
        icon: card.icon,
        image_url: card.image_url,
        badge_text: card.badge_text,
        availability,
        form: {
          id: card.form.id,
          title: card.form.title,
          category: card.form.category,
          version_id: versionToUse.id,
          version_number: versionToUse.version_number,
          schema: versionToUse.schema_definition,
        },
      },
    });
  } catch (error) {
    console.error("getPublicCardBySlug error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve registration form details",
      error: error.message,
    });
  }
};

/**
 * Upload a file for dynamic registration form
 */
exports.uploadRegistrationFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file was uploaded",
      });
    }

    const file = req.file;
    const fileUrl = `/uploads/registrations/${file.filename}`;

    return res.status(201).json({
      success: true,
      message: "File uploaded successfully",
      data: {
        original_filename: file.originalname,
        stored_filename: file.filename,
        mime_type: file.mimetype,
        file_size: file.size,
        storage_path: file.path,
        public_url: fileUrl,
        field_key: req.body?.field_key || null,
      },
    });
  } catch (error) {
    console.error("uploadRegistrationFile error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to upload file",
    });
  }
};

/**
 * Submit dynamic registration
 */
exports.submitRegistration = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { card_id, values = {}, files = [] } = req.body;

    if (!card_id) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Card ID is required",
      });
    }

    // 1. Retrieve the registration card
    const card = await RegistrationCard.findByPk(card_id, {
      include: [
        {
          model: RegistrationForm,
          as: "form",
          include: [{ model: RegistrationFormVersion, as: "currentVersion" }],
        },
        {
          model: RegistrationFormVersion,
          as: "assignedVersion",
        },
      ],
      transaction,
    });

    if (!card) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Registration card not found",
      });
    }

    if (card.status !== "PUBLISHED") {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "This registration card is not currently published or open for registration.",
      });
    }

    if (card.form?.status !== "ACTIVE") {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "The registration form associated with this card is inactive.",
      });
    }

    // 2. Validate availability (dates and capacity)
    const submissionCount = await Registration.count({
      where: { registration_card_id: card.id },
      transaction,
    });
    const availability = calculateCardAvailability(card, submissionCount);
    if (!availability.is_open) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Registration is currently unavailable: ${availability.label}`,
      });
    }

    // 3. Resolve active form version
    const activeVersion = card.assignedVersion || card.form.currentVersion;
    if (!activeVersion || !activeVersion.schema_definition) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Registration form schema definition is missing.",
      });
    }

    // 3.1. Resolve and validate optional Sponsorship Level if provided
    let resolvedSponsorshipLevel = null;
    const requestedLevelId =
      req.body.sponsorship_level_id ||
      values.sponsorship_level_id ||
      values.sponsorship_level ||
      req.body.level_id ||
      req.body.level;

    if (requestedLevelId) {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          String(requestedLevelId)
        );

      resolvedSponsorshipLevel = await SponsorshipLevel.findOne({
        where: isUuid ? { id: requestedLevelId } : { slug: String(requestedLevelId).toLowerCase() },
        transaction,
      });

      if (!resolvedSponsorshipLevel) {
        resolvedSponsorshipLevel = await SponsorshipLevel.findOne({
          where: {
            name: { [Op.iLike]: `%${String(requestedLevelId).trim()}%` },
          },
          transaction,
        });
      }

      if (resolvedSponsorshipLevel) {
        if (resolvedSponsorshipLevel.status !== "PUBLISHED") {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `The selected sponsorship level (${resolvedSponsorshipLevel.name}) is currently not published.`,
          });
        }

        const now = new Date();
        if (
          resolvedSponsorshipLevel.opening_date &&
          new Date(resolvedSponsorshipLevel.opening_date) > now
        ) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Sponsorship level (${resolvedSponsorshipLevel.name}) is not yet open for registration.`,
          });
        }

        if (
          resolvedSponsorshipLevel.closing_date &&
          new Date(resolvedSponsorshipLevel.closing_date) < now
        ) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Sponsorship level (${resolvedSponsorshipLevel.name}) registration is closed.`,
          });
        }

        if (resolvedSponsorshipLevel.capacity) {
          const activeSponsorCount = await Registration.count({
            where: {
              sponsorship_level_id: resolvedSponsorshipLevel.id,
              status: { [Op.notIn]: ["CANCELLED", "REJECTED"] },
            },
            transaction,
          });

          if (activeSponsorCount >= resolvedSponsorshipLevel.capacity) {
            await transaction.rollback();
            return res.status(400).json({
              success: false,
              message: `Sponsorship level (${resolvedSponsorshipLevel.name}) has reached its maximum capacity.`,
            });
          }
        }
      }
    }

    // 4. Validate submitted values and conditional rules on the backend
    // Merge uploaded files from req.files (if multipart) and JSON files list
    const allFiles = [...files];
    if (req.files && Array.isArray(req.files)) {
      for (const f of req.files) {
        allFiles.push({
          field_key: f.fieldname || req.body?.field_key,
          original_filename: f.originalname,
          stored_filename: f.filename,
          mime_type: f.mimetype,
          file_size: f.size,
          storage_path: f.path,
          public_url: `/uploads/registrations/${f.filename}`,
        });
      }
    }

    const validationResult = validateRegistrationSubmission(
      activeVersion.schema_definition,
      values,
      allFiles
    );

    if (!validationResult.isValid) {
      await transaction.rollback();
      return res.status(422).json({
        success: false,
        message: "Validation failed for registration submission",
        errors: validationResult.errors,
      });
    }

    // 5. Generate unique reference number
    const referenceNumber = await generateReferenceNumber(transaction);

    // 6. Extract common applicant metadata for high-level searching/filtering
    const cleanVals = validationResult.cleanValues;
    const applicantName =
      cleanVals.full_name ||
      cleanVals.name ||
      cleanVals.contact_person ||
      (cleanVals.first_name ? `${cleanVals.first_name} ${cleanVals.last_name || ""}`.trim() : null) ||
      cleanVals.company_name ||
      "Applicant";

    const applicantEmail = cleanVals.email || cleanVals.contact_email || cleanVals.company_email || null;
    const applicantPhone = cleanVals.phone || cleanVals.phone_number || cleanVals.contact_phone || null;
    const applicantCompany = cleanVals.company_name || cleanVals.company || cleanVals.organization || null;

    // 7. Create Registration record
    const registration = await Registration.create(
      {
        reference_number: referenceNumber,
        registration_card_id: card.id,
        form_id: card.form.id,
        form_version_id: activeVersion.id,
        version_number: activeVersion.version_number,
        status: "SUBMITTED",
        applicant_name: applicantName,
        applicant_email: applicantEmail,
        applicant_phone: applicantPhone,
        applicant_company: applicantCompany,
        sponsorship_level_id: resolvedSponsorshipLevel ? resolvedSponsorshipLevel.id : null,
        required_amount_snapshot: resolvedSponsorshipLevel ? resolvedSponsorshipLevel.amount : null,
        currency_snapshot: resolvedSponsorshipLevel ? resolvedSponsorshipLevel.currency : "ETB",
        payment_terms_snapshot: resolvedSponsorshipLevel ? resolvedSponsorshipLevel.payment_terms : null,
        payment_status: "NOT_PAID",
        submitted_at: new Date(),
      },
      { transaction }
    );

    // 8. Create RegistrationResponse records for each configured field that was submitted
    const fieldsMap = {};
    for (const f of validationResult.fields) {
      fieldsMap[f.key] = f;
    }

    // 7.1. Booth selection: hold the chosen booth (RESERVED) until the registration is reviewed.
    // One booth per registration; the stored answer becomes a readable "A-07 · Hall" label.
    let heldBooth = null;
    const boothField = validationResult.fields.find((f) => f.type === "booth" && cleanVals[f.key]);
    if (boothField) {
      try {
        heldBooth = await holdBooth({ value: cleanVals[boothField.key], registration, transaction });
        cleanVals[boothField.key] = heldBooth.label;
      } catch (err) {
        if (err instanceof BoothSelectionError) {
          await transaction.rollback();
          return res.status(err.status).json({
            success: false,
            message: err.message,
            errors: { [boothField.key]: err.message },
          });
        }
        throw err;
      }
    }

    const responseRecords = [];
    for (const [key, val] of Object.entries(cleanVals)) {
      const fieldDef = fieldsMap[key];
      if (!fieldDef) continue;

      responseRecords.push({
        registration_id: registration.id,
        field_key: key,
        field_label: fieldDef.label || key,
        field_type: fieldDef.type || "text",
        section_id: fieldDef.section_id || null,
        response_value: val,
      });
    }

    if (responseRecords.length > 0) {
      await RegistrationResponse.bulkCreate(responseRecords, { transaction });
    }

    // 9. Store RegistrationFile records
    if (allFiles && allFiles.length > 0) {
      const fileRecords = allFiles.map((f) => ({
        registration_id: registration.id,
        field_key: f.field_key || "document",
        original_filename: f.original_filename,
        stored_filename: f.stored_filename,
        mime_type: f.mime_type,
        file_size: f.file_size,
        storage_path: f.storage_path,
        public_url: f.public_url || `/uploads/registrations/${f.stored_filename}`,
      }));
      await RegistrationFile.bulkCreate(fileRecords, { transaction });
    }

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Registration submitted successfully",
      data: {
        id: registration.id,
        reference_number: registration.reference_number,
        status: registration.status,
        submitted_at: registration.submitted_at,
        applicant_name: registration.applicant_name,
        applicant_email: registration.applicant_email,
        card_title: card.title,
        sponsorship_level: resolvedSponsorshipLevel
          ? {
              id: resolvedSponsorshipLevel.id,
              name: resolvedSponsorshipLevel.name,
              amount: parseFloat(resolvedSponsorshipLevel.amount) || 0,
              currency: resolvedSponsorshipLevel.currency || "ETB",
              payment_terms: resolvedSponsorshipLevel.payment_terms,
            }
          : null,
        required_amount: resolvedSponsorshipLevel
          ? parseFloat(resolvedSponsorshipLevel.amount) || 0
          : null,
        currency: resolvedSponsorshipLevel ? resolvedSponsorshipLevel.currency : null,
        payment_status: registration.payment_status,
        booth: heldBooth ? { id: heldBooth.slot.id, code: heldBooth.slot.slot_code, label: heldBooth.label, status: "RESERVED" } : null,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error("submitRegistration error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit registration",
      error: error.message,
    });
  }
};

