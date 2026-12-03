"use strict";

const {
  Registration,
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationResponse,
  RegistrationFile,
  User,
  ExhibitionSlot,
  ExhibitionArea,
  sequelize,
} = require("../../models");
const {
  allocateToRegistration,
  releaseHold,
  BoothSelectionError,
} = require("../../services/boothSelectionService");
const { Op } = require("sequelize");
const fs = require("fs");
const path = require("path");

/**
 * List submitted registrations with filtering, searching, and pagination
 */
exports.listSubmissions = async (req, res) => {
  try {
    const {
      search = "",
      card_id,
      form_id,
      status,
      start_date,
      end_date,
      page = 1,
      limit = 15,
      sortBy = "submitted_at",
      sortOrder = "DESC",
    } = req.query;

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const where = {};

    if (card_id) {
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(card_id)) {
        where.registration_card_id = card_id;
      } else {
        const foundCard = await RegistrationCard.findOne({ where: { slug: card_id } });
        if (foundCard) {
          where.registration_card_id = foundCard.id;
        } else {
          where.registration_card_id = card_id;
        }
      }
    }
    if (form_id) where.form_id = form_id;
    if (status) where.status = status;

    if (start_date || end_date) {
      where.submitted_at = {};
      if (start_date) where.submitted_at[Op.gte] = new Date(start_date);
      if (end_date) {
        const end = new Date(end_date);
        end.setHours(23, 59, 59, 999);
        where.submitted_at[Op.lte] = end;
      }
    }

    if (search.trim()) {
      where[Op.or] = [
        { reference_number: { [Op.iLike]: `%${search.trim()}%` } },
        { applicant_name: { [Op.iLike]: `%${search.trim()}%` } },
        { applicant_email: { [Op.iLike]: `%${search.trim()}%` } },
        { applicant_phone: { [Op.iLike]: `%${search.trim()}%` } },
        { applicant_company: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows: submissions, count: total } = await Registration.findAndCountAll({
      where,
      limit: parseInt(limit, 10),
      offset,
      order: [[sortBy, sortOrder.toUpperCase()]],
      include: [
        {
          model: RegistrationCard,
          as: "card",
          attributes: ["id", "title", "slug", "icon"],
        },
        {
          model: RegistrationForm,
          as: "form",
          attributes: ["id", "title", "slug", "category"],
        },
        {
          model: RegistrationFormVersion,
          as: "formVersion",
          attributes: ["id", "version_number"],
        },
        {
          model: User,
          as: "reviewer",
          attributes: ["user_id", "full_name", "email"],
        },
      ],
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      data: submissions,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("listSubmissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list registration submissions",
      error: error.message,
    });
  }
};

/**
 * Get single submission with full details, submitted responses, files, and original form version
 */
exports.getSubmissionById = async (req, res) => {
  try {
    const { id } = req.params;

    const submission = await Registration.findByPk(id, {
      include: [
        {
          model: RegistrationCard,
          as: "card",
        },
        {
          model: RegistrationForm,
          as: "form",
        },
        {
          model: RegistrationFormVersion,
          as: "formVersion",
        },
        {
          model: RegistrationResponse,
          as: "responses",
        },
        {
          model: RegistrationFile,
          as: "files",
        },
        {
          model: User,
          as: "reviewer",
          attributes: ["user_id", "full_name", "email"],
        },
        {
          model: ExhibitionSlot,
          as: "requestedSlot",
          attributes: ["id", "slot_code", "slot_name", "dimensions", "slot_type", "status"],
          include: [{ model: ExhibitionArea, as: "area", attributes: ["id", "name"] }],
        },
      ],
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Registration submission not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: submission,
    });
  } catch (error) {
    console.error("getSubmissionById error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve registration submission",
      error: error.message,
    });
  }
};

/**
 * Update registration status (SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, CANCELLED)
 */
exports.updateSubmissionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const submission = await Registration.findByPk(id);
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Registration submission not found",
      });
    }

    const updates = {
      status,
      reviewed_by: req.user?.user_id || null,
      reviewed_at: new Date(),
    };
    if (notes !== undefined) {
      updates.notes = notes;
    }

    // Booth the exhibitor selected (if any): allocate it on approval, free it on rejection/cancellation.
    // A booth problem never blocks the status change; the admin is told and can allocate by hand.
    let boothMessage = null;
    const transaction = await sequelize.transaction();
    try {
      await submission.update(updates, { transaction });

      if (submission.requested_slot_id && status === "APPROVED") {
        try {
          const { slot } = await allocateToRegistration({
            slotId: submission.requested_slot_id,
            registration: submission,
            allocatedBy: req.user?.user_id || null,
            notes: "Booth selected by the exhibitor on the registration form",
            transaction,
          });
          boothMessage = `Booth ${slot.slot_code} allocated.`;
        } catch (err) {
          if (!(err instanceof BoothSelectionError)) throw err;
          boothMessage = `The selected booth could not be allocated: ${err.message} Allocate a booth from Exhibition.`;
        }
      } else if (submission.requested_slot_id && (status === "REJECTED" || status === "CANCELLED")) {
        const freed = await releaseHold({ registration: submission, transaction });
        if (freed) boothMessage = `Booth ${freed.slot_code} is available again.`;
      }

      await transaction.commit();
    } catch (err) {
      if (!transaction.finished) await transaction.rollback();
      throw err;
    }

    return res.status(200).json({
      success: true,
      message: [`Registration status updated to ${status}.`, boothMessage].filter(Boolean).join(" "),
      data: submission,
      booth_message: boothMessage,
    });
  } catch (error) {
    console.error("updateSubmissionStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update registration status",
      error: error.message,
    });
  }
};

/**
 * Export registrations in CSV or JSON
 */
exports.exportSubmissions = async (req, res) => {
  try {
    const { card_id, form_id, status, format = "csv" } = req.query;

    const where = {};
    if (card_id) {
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(card_id)) {
        where.registration_card_id = card_id;
      } else {
        const foundCard = await RegistrationCard.findOne({ where: { slug: card_id } });
        if (foundCard) {
          where.registration_card_id = foundCard.id;
        } else {
          where.registration_card_id = card_id;
        }
      }
    }
    if (form_id) where.form_id = form_id;
    if (status) where.status = status;

    const submissions = await Registration.findAll({
      where,
      order: [["submitted_at", "DESC"]],
      include: [
        { model: RegistrationCard, as: "card", attributes: ["title"] },
        { model: RegistrationForm, as: "form", attributes: ["title"] },
        { model: RegistrationResponse, as: "responses" },
      ],
    });

    if (format === "json") {
      return res.status(200).json({
        success: true,
        data: submissions,
      });
    }

    // CSV format
    const rows = [
      ["Reference Number", "Registration Category", "Form Title", "Applicant Name", "Email", "Phone", "Company", "Status", "Submitted At"],
    ];

    for (const sub of submissions) {
      rows.push([
        sub.reference_number,
        sub.card?.title || "",
        sub.form?.title || "",
        sub.applicant_name || "",
        sub.applicant_email || "",
        sub.applicant_phone || "",
        sub.applicant_company || "",
        sub.status,
        new Date(sub.submitted_at).toISOString(),
      ]);
    }

    const csvContent = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=registrations_${Date.now()}.csv`);
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("exportSubmissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export submissions",
      error: error.message,
    });
  }
};

/**
 * Securely download uploaded file
 */
exports.downloadFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    const fileRecord = await RegistrationFile.findByPk(fileId);
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: "File record not found",
      });
    }

    if (!fs.existsSync(fileRecord.storage_path)) {
      return res.status(404).json({
        success: false,
        message: "Physical file was not found on server storage",
      });
    }

    res.setHeader("Content-Type", fileRecord.mime_type || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(fileRecord.original_filename)}"`
    );

    const stream = fs.createReadStream(fileRecord.storage_path);
    stream.pipe(res);
  } catch (error) {
    console.error("downloadFile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to download file",
      error: error.message,
    });
  }
};

