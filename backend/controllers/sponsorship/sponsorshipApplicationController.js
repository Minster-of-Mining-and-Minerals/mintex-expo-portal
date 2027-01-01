"use strict";

const {
  Registration,
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationResponse,
  RegistrationFile,
  SponsorshipLevel,
  SponsorshipPayment,
  User,
  sequelize,
} = require("../../models");
const { Op } = require("sequelize");

/**
 * List sponsorship applications (admin)
 */
exports.listApplications = async (req, res) => {
  try {
    const {
      level_id,
      payment_status,
      status,
      search,
      start_date,
      end_date,
      page = 1,
      limit = 20,
    } = req.query;

    const whereClause = {
      [Op.or]: [
        { sponsorship_level_id: { [Op.ne]: null } },
        { "$card.slug$": "sponsor-registration" },
      ],
    };

    if (level_id) {
      whereClause.sponsorship_level_id = level_id;
    }

    if (payment_status) {
      whereClause.payment_status = payment_status;
    }

    if (status) {
      whereClause.status = status;
    }

    if (start_date || end_date) {
      whereClause.submitted_at = {};
      if (start_date) whereClause.submitted_at[Op.gte] = new Date(start_date);
      if (end_date) whereClause.submitted_at[Op.lte] = new Date(end_date);
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      whereClause[Op.and] = [
        {
          [Op.or]: [
            { reference_number: { [Op.iLike]: q } },
            { applicant_name: { [Op.iLike]: q } },
            { applicant_email: { [Op.iLike]: q } },
            { applicant_company: { [Op.iLike]: q } },
            { applicant_phone: { [Op.iLike]: q } },
            { payment_reference: { [Op.iLike]: q } },
          ],
        },
      ];
    }

    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    const { count, rows } = await Registration.findAndCountAll({
      where: whereClause,
      order: [["submitted_at", "DESC"]],
      limit: parseInt(limit),
      offset,
      include: [
        {
          model: RegistrationCard,
          as: "card",
          attributes: ["id", "title", "slug", "icon"],
        },
        {
          model: SponsorshipLevel,
          as: "sponsorshipLevel",
          attributes: ["id", "name", "slug", "icon", "amount", "currency", "badge_text"],
        },
        {
          model: SponsorshipPayment,
          as: "payments",
          // Loaded in a second query: with a page limit, a joined one-to-many include makes
          // Sequelize nest the main query, and the "$card.slug$" filter above can't see "card".
          separate: true,
          attributes: ["id", "registration_id", "amount", "currency", "payment_method", "payment_status", "transaction_reference", "created_at"],
        },
      ],
      distinct: true,
    });

    const formattedRows = rows.map((reg) => {
      const plain = reg.toJSON();
      const totalPaid = (plain.payments || [])
        .filter((p) => p.payment_status === "VERIFIED")
        .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

      return {
        ...plain,
        required_amount_snapshot: parseFloat(plain.required_amount_snapshot) || 0,
        total_paid: totalPaid,
      };
    });

    return res.status(200).json({
      success: true,
      data: formattedRows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("listApplications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list sponsorship applications",
      error: error.message,
    });
  }
};

/**
 * Get single sponsorship application by ID with full details
 */
exports.getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;

    const application = await Registration.findByPk(id, {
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
          model: SponsorshipLevel,
          as: "sponsorshipLevel",
          include: ["benefits"],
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
          model: SponsorshipPayment,
          as: "payments",
          include: [
            {
              model: User,
              as: "verifier",
              attributes: ["user_id", "email", "full_name"],
            },
          ],
        },
        {
          model: User,
          as: "reviewer",
          attributes: ["user_id", "email", "full_name"],
        },
      ],
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Sponsorship application not found",
      });
    }

    const plain = application.toJSON();
    const totalPaid = (plain.payments || [])
      .filter((p) => p.payment_status === "VERIFIED")
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        ...plain,
        required_amount_snapshot: parseFloat(plain.required_amount_snapshot) || 0,
        total_paid: totalPaid,
      },
    });
  } catch (error) {
    console.error("getApplicationById error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sponsorship application",
      error: error.message,
    });
  }
};

/**
 * Update payment status and reviewer notes
 */
exports.updatePaymentStatus = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      payment_status,
      payment_reference,
      application_status,
      notes,
    } = req.body;

    const validPaymentStatuses = [
      "NOT_PAID",
      "PARTIALLY_PAID",
      "PAID",
      "PAYMENT_PENDING",
      "PAYMENT_VERIFICATION_REQUIRED",
      "REFUNDED",
    ];

    if (payment_status && !validPaymentStatuses.includes(payment_status)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const application = await Registration.findByPk(id, { transaction });
    if (!application) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const updates = {
      reviewed_by: req.user?.user_id || null,
      reviewed_at: new Date(),
    };

    if (payment_status) updates.payment_status = payment_status;
    if (payment_reference !== undefined) updates.payment_reference = payment_reference?.trim() || null;
    if (application_status) updates.status = application_status;
    if (notes !== undefined) updates.notes = notes?.trim() || null;

    await application.update(updates, { transaction });
    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      data: application,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("updatePaymentStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update payment status",
      error: error.message,
    });
  }
};

/**
 * Record a payment transaction
 */
exports.recordPayment = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const {
      amount,
      currency = "ETB",
      payment_method = "Bank Transfer",
      transaction_reference,
      receipt_url,
      notes,
      auto_verify = false,
    } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "A positive payment amount is required",
      });
    }

    const application = await Registration.findByPk(id, {
      include: ["sponsorshipLevel", "payments"],
      transaction,
    });

    if (!application) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const isVerified = !!auto_verify;
    const payment = await SponsorshipPayment.create(
      {
        registration_id: application.id,
        sponsorship_level_id: application.sponsorship_level_id,
        amount: parseFloat(amount),
        currency: currency.toUpperCase(),
        payment_method,
        transaction_reference: transaction_reference?.trim() || null,
        receipt_url: receipt_url?.trim() || null,
        payment_status: isVerified ? "VERIFIED" : "PENDING",
        notes: notes?.trim() || null,
        verified_by: isVerified ? req.user?.user_id || null : null,
        verified_at: isVerified ? new Date() : null,
      },
      { transaction }
    );

    // Calculate updated total paid
    const allVerifiedPayments = (application.payments || [])
      .filter((p) => p.payment_status === "VERIFIED")
      .map((p) => parseFloat(p.amount || 0));

    if (isVerified) {
      allVerifiedPayments.push(parseFloat(amount));
    }

    const totalVerified = allVerifiedPayments.reduce((a, b) => a + b, 0);
    const requiredAmount = parseFloat(application.required_amount_snapshot) || 0;

    let newPaymentStatus = application.payment_status;
    if (requiredAmount > 0 && totalVerified >= requiredAmount) {
      newPaymentStatus = "PAID";
    } else if (totalVerified > 0) {
      newPaymentStatus = "PARTIALLY_PAID";
    }

    await application.update(
      {
        payment_status: newPaymentStatus,
        payment_reference: transaction_reference?.trim() || application.payment_reference,
        reviewed_by: req.user?.user_id || application.reviewed_by,
        reviewed_at: new Date(),
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Payment transaction recorded successfully",
      data: payment,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("recordPayment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record payment transaction",
      error: error.message,
    });
  }
};

/**
 * Export sponsorship applications as CSV
 */
exports.exportApplications = async (req, res) => {
  try {
    const { level_id, payment_status, status } = req.query;

    const whereClause = {
      [Op.or]: [
        { sponsorship_level_id: { [Op.ne]: null } },
        { "$card.slug$": "sponsor-registration" },
      ],
    };

    if (level_id) whereClause.sponsorship_level_id = level_id;
    if (payment_status) whereClause.payment_status = payment_status;
    if (status) whereClause.status = status;

    const applications = await Registration.findAll({
      where: whereClause,
      order: [["submitted_at", "DESC"]],
      include: [
        { model: RegistrationCard, as: "card", attributes: ["title", "slug"] },
        { model: SponsorshipLevel, as: "sponsorshipLevel", attributes: ["name", "amount", "currency"] },
      ],
    });

    const headers = [
      "Reference Number",
      "Organization",
      "Contact Person",
      "Email",
      "Phone",
      "Sponsorship Level",
      "Required Amount",
      "Currency",
      "Payment Status",
      "Payment Reference",
      "Application Status",
      "Submitted At",
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = applications.map((app) => [
      escapeCsv(app.reference_number),
      escapeCsv(app.applicant_company || app.applicant_name),
      escapeCsv(app.applicant_name),
      escapeCsv(app.applicant_email),
      escapeCsv(app.applicant_phone),
      escapeCsv(app.sponsorshipLevel?.name || "General Sponsor"),
      escapeCsv(app.required_amount_snapshot || app.sponsorshipLevel?.amount || 0),
      escapeCsv(app.currency_snapshot || "ETB"),
      escapeCsv(app.payment_status),
      escapeCsv(app.payment_reference),
      escapeCsv(app.status),
      escapeCsv(app.submitted_at ? new Date(app.submitted_at).toISOString() : ""),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="sponsorship_applications_${new Date().toISOString().slice(0, 10)}.csv"`
    );

    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("exportApplications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export applications",
      error: error.message,
    });
  }
};

