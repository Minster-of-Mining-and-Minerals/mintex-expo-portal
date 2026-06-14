const Joi = require("joi");
const {
  isSameCalendarDay,
  maxScheduleEnd,
  isValidScheduleWindow,
} = require("../../utils/scheduleStatus");

function validateScheduleWindow(value, helpers) {
  const { start_date, end_date } = helpers.state.ancestors[0] || {};
  if (!start_date || !end_date) return value;

  const start = new Date(start_date);
  const end = new Date(end_date);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return value;

  if (!isSameCalendarDay(start, end)) {
    return helpers.error("duration.sameDay");
  }

  if (end.getTime() > maxScheduleEnd(start).getTime()) {
    return helpers.error("duration.maxWithinDay");
  }

  if (!isValidScheduleWindow(start, end)) {
    return helpers.error("duration.invalidWindow");
  }

  return value;
}

const createScheduleSchema = Joi.object({
    event_id: Joi.string().guid({ version: "uuidv4" }).required().messages({
        "string.empty": "Event ID is required.",
        "string.guid": "Event ID must be a valid UUID.",
    }),
    topic: Joi.string().trim().min(1).max(255).required().messages({
        "string.empty": "Session topic is required.",
        "string.min": "Session topic is required.",
        "any.required": "Session topic is required.",
    }),
    presenter: Joi.string().trim().min(1).max(255).required().messages({
        "string.empty": "Presenter is required.",
        "string.min": "Presenter is required.",
        "any.required": "Presenter is required.",
    }),
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().iso().required().messages({
        "date.base": "Start date must be a valid ISO-8601 UTC datetime.",
        "date.format": "Start date must be ISO-8601 UTC (e.g. 2024-06-13T11:00:00.000Z).",
        "any.required": "Start date is required.",
    }),
    end_date: Joi.date().iso().required().greater(Joi.ref("start_date")).custom(validateScheduleWindow).messages({
        "date.base": "End date must be a valid ISO-8601 UTC datetime.",
        "date.format": "End date must be ISO-8601 UTC (e.g. 2024-06-13T13:00:00.000Z).",
        "date.greater": "End date must be after start date.",
        "any.required": "End date is required.",
        "duration.sameDay": "Session must start and end on the same calendar day.",
        "duration.maxWithinDay":
            "Session cannot exceed 24 hours and must end before the day is over.",
        "duration.invalidWindow": "Invalid session time window.",
    }),
    check_in_start: Joi.date().iso().allow(null).optional(),
    check_in_end: Joi.date().iso().allow(null).optional(),
    session_link: Joi.string().uri().max(255).allow(null, "").optional(),
    allow_late_check_in: Joi.boolean().optional(),
    late_after_minutes: Joi.number().integer().min(0).optional(),
});

const updateScheduleSchema = Joi.object({
    topic: Joi.string().trim().min(1).max(255).optional(),
    presenter: Joi.string().trim().min(1).max(255).optional().messages({
        "string.empty": "Presenter cannot be empty.",
        "string.min": "Presenter cannot be empty.",
    }),
    title: Joi.string().max(255).allow(null, "").optional(),
    start_date: Joi.date().iso().optional(),
    end_date: Joi.date().iso().optional(),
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
        if (!isSameCalendarDay(start, end)) {
            return helpers.error("duration.sameDay");
        }
        if (end.getTime() > maxScheduleEnd(start).getTime()) {
            return helpers.error("duration.maxWithinDay");
        }
        if (!isValidScheduleWindow(start, end)) {
            return helpers.error("duration.invalidWindow");
        }
    }
    return value;
}).messages({
    "duration.sameDay": "Session must start and end on the same calendar day.",
    "duration.maxWithinDay":
        "Session cannot exceed 24 hours and must end before the day is over.",
    "duration.invalidWindow": "Invalid session time window.",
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
