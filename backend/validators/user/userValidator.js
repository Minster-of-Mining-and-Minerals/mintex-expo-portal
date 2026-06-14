const Joi = require("joi");
const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)(9|7)\d{8}$/;
// =================== Create User Schema ===================
const createUserSchema = Joi.object({
  full_name: Joi.string().min(3).max(100).required().messages({
    "string.empty": "Full name is required.",
    "string.min": "Full name must be at least 3 characters long.",
  }),

  gender: Joi.string().valid("MALE", "FEMALE").required().messages({
    "any.only": "Gender must be MALE or FEMALE.",
    "any.required": "Gender is required.",
    "string.empty": "Gender is required.",
  }),

  email: Joi.string().email().required().messages({
    "string.empty": "Email is required.",
    "string.email": "Please provide a valid email address.",
  }),

  phone_number: Joi.string()
    .pattern(ETHIOPIAN_PHONE_REGEX)
    .required()
    .messages({
      "string.empty": "Phone number is required.",
      "string.pattern.base":
        "Phone number must be a valid Ethiopian format (e.g., +2519XXXXXXXX or 09XXXXXXXX).",
    }),


  role_ids: Joi.array()
    .items(
      Joi.string()
        .guid({ version: "uuidv4" })
        .messages({ "string.guid": "Each role ID must be a valid UUID." })
    )
    .optional()
    .allow(null)
    .messages({
      "array.base": "Role ID must be an array of UUIDs.",
    }),

  structure_id: Joi.string().guid({ version: "uuidv4" }).optional().allow(null, ""),
  department_id: Joi.string().guid({ version: "uuidv4" }).optional().allow(null, ""),
});

// =================== Update User Schema ===================
const updateUserSchema = Joi.object({
  full_name: Joi.string().min(3).max(100).optional(),
  gender: Joi.string().valid("MALE", "FEMALE").optional().messages({
    "any.only": "Gender must be MALE or FEMALE.",
  }),
  email: Joi.string().email().optional(),
  phone_number: Joi.string()
    .pattern(ETHIOPIAN_PHONE_REGEX)
    .optional()
    .messages({
      "string.pattern.base":
        "Phone number must be a valid Ethiopian format (e.g., +2519XXXXXXXX or 09XXXXXXXX).",
    }),
  // Allow updating assigned roles
  role_ids: Joi.array()
    .items(Joi.string().guid({ version: "uuidv4" }))
    .optional()
    .messages({
      "string.guid": "Each role ID must be a valid UUID.",
    }),
  is_active: Joi.boolean().optional(),
  structure_id: Joi.string().guid({ version: "uuidv4" }).optional().allow(null),
  department_id: Joi.string().guid({ version: "uuidv4" }).optional().allow(null, ""),
  profile_image_attachment_id: Joi.string()
    .guid({ version: "uuidv4" })
    .optional()
    .allow(null, ""),
});

// =================== Validators ===================
exports.validateCreateUser = (req, res, next) => {
  const { error } = createUserSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.details[0].message,
    });
  }
  next();
};

exports.validateUpdateUser = (req, res, next) => {
  console.log("validate update user reached");
  const { error } = updateUserSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.details[0].message,
    });
  }
  next();
};
