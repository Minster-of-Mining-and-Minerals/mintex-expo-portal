const Joi = require("joi");

const registerParticipantsSchema = Joi.object({
    schedule_id: Joi.string().guid({ version: "uuidv4" }).required().messages({
        "string.empty": "Schedule ID is required.",
        "string.guid": "Schedule ID must be a valid UUID.",
    }),
    user_ids: Joi.array().items(
        Joi.string().guid({ version: "uuidv4" }).required()
    ).min(1).required().messages({
        "array.base": "User IDs must be an array.",
        "array.min": "At least one user must be provided.",
        "any.required": "User IDs are required.",
    }),
});

const updateInvitationStatusSchema = Joi.object({
    invitation_status: Joi.string().valid("PENDING", "SENT", "CONFIRMED", "CANCELLED").required().messages({
        "any.only": "Invalid invitation status.",
        "any.required": "Invitation status is required.",
    }),
});

exports.validateRegisterParticipants = (req, res, next) => {
    const { error } = registerParticipantsSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};

exports.validateUpdateInvitationStatus = (req, res, next) => {
    const { error } = updateInvitationStatusSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};
