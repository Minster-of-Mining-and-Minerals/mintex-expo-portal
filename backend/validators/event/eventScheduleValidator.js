const Joi = require("joi");
const { MIN_SCHEDULE_DURATION_MS } = require("../../utils/scheduleStatus");

const MIN_DURATION_MS = MIN_SCHEDULE_DURATION_MS;

function validateMinDuration(value, helpers) {
  const { start_date, end_date } = helpers.state.ancestors[0] || {};
  if (!start_date || !end_date) return value;
  const start = new Date(start_date);
  const end = new Date(end_date);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return value;
  if (end.getTime() - start.getTime() < MIN_DURATION_MS) {
    return helpers.error("duration.min24h");
  }
  return value;
}

const createScheduleSchema = Joi.object({
    event_id: Joi.string().guid({ version: "uuidv4" }).required().messages({
        "string.empty": "Event ID is required.",
        "string.guid": "Event ID must be a valid UUID.",
    }),
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().required().messages({
        "date.base": "Start date must be a valid date.",
        "any.required": "Start date is required.",
    }),
    end_date: Joi.date().required().greater(Joi.ref("start_date")).custom(validateMinDuration).messages({
        "date.base": "End date must be a valid date.",
        "date.greater": "End date must be after start date.",
        "any.required": "End date is required.",
        "duration.min24h": "Schedule duration must be at least 24 hours.",
    }),
    check_in_start: Joi.date().iso().allow(null).optional(),
    check_in_end: Joi.date().iso().allow(null).optional(),
    session_link: Joi.string().uri().max(255).allow(null, "").optional(),
    allow_late_check_in: Joi.boolean().optional(),
    late_after_minutes: Joi.number().integer().min(0).optional(),
});

const updateScheduleSchema = Joi.object({
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().optional(),
    end_date: Joi.date().optional(),
    check_in_start: Joi.date().iso().allow(null).optional(),
    check_in_end: Joi.date().iso().allow(null).optional(),
    session_link: Joi.string().uri().max(255).allow(null, "").optional(),
    status: Joi.string().valid("UPCOMING", "ONGOING", "COMPLETED", "CANCELLED").optional(),
    allow_late_check_in: Joi.boolean().optional(),
    late_after_minutes: Joi.number().integer().min(0).optional(),
}).custom((value, helpers) => {
    const { start_date, end_date } = value;
    if (start_date && end_date) {
        const start = new Date(start_date);
        const end = new Date(end_date);
        if (end.getTime() - start.getTime() < MIN_DURATION_MS) {
            return helpers.error("duration.min24h");
        }
    }
    return value;
}).messages({
    "duration.min24h": "Schedule duration must be at least 24 hours.",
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
