const Joi = require("joi");

const createScheduleSchema = Joi.object({
    event_id: Joi.string().guid({ version: "uuidv4" }).required().messages({
        "string.empty": "Event ID is required.",
        "string.guid": "Event ID must be a valid UUID.",
    }),
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().iso().required().messages({
        "date.base": "Start date must be a valid date.",
        "any.required": "Start date is required.",
    }),
    end_date: Joi.date().iso().greater(Joi.ref("start_date")).required().messages({
        "date.base": "End date must be a valid date.",
        "date.greater": "End date must be after start date.",
        "any.required": "End date is required.",
    }),
    check_in_start: Joi.date().iso().allow(null).optional(),
    check_in_end: Joi.date().iso().allow(null).optional(),
    session_link: Joi.string().uri().max(255).allow(null, "").optional(),
    allow_late_check_in: Joi.boolean().optional(),
    late_after_minutes: Joi.number().integer().min(0).optional(),
});

const updateScheduleSchema = Joi.object({
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().iso().optional(),
    end_date: Joi.date().iso().optional(),
    check_in_start: Joi.date().iso().allow(null).optional(),
    check_in_end: Joi.date().iso().allow(null).optional(),
    session_link: Joi.string().uri().max(255).allow(null, "").optional(),
    status: Joi.string().valid("UPCOMING", "ONGOING", "COMPLETED", "CANCELLED").optional(),
    allow_late_check_in: Joi.boolean().optional(),
    late_after_minutes: Joi.number().integer().min(0).optional(),
});

exports.validateCreateSchedule = (req, res, next) => {
    const { error } = createScheduleSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};

exports.validateUpdateSchedule = (req, res, next) => {
    const { error } = updateScheduleSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};
