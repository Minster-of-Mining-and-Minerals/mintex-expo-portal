const Joi = require("joi");

const createEventSchema = Joi.object({
    title: Joi.string().min(3).max(255).required().messages({
        "string.empty": "Title is required.",
        "string.min": "Title must be at least 3 characters long.",
    }),
    description: Joi.string().allow(null, "").optional(),
    structure_id: Joi.string().guid({ version: "uuidv4" }).required().messages({
        "string.empty": "Structure ID is required.",
        "string.guid": "Structure ID must be a valid UUID.",
    }),
});

const updateEventSchema = Joi.object({
    title: Joi.string().min(3).max(255).optional(),
    description: Joi.string().allow(null, "").optional(),
    structure_id: Joi.string().guid({ version: "uuidv4" }).optional(),
    is_active: Joi.boolean().optional(),
});

exports.validateCreateEvent = (req, res, next) => {
    const { error } = createEventSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};

exports.validateUpdateEvent = (req, res, next) => {
    const { error } = updateEventSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};
