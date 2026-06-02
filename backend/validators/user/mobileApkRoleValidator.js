"use strict";

const Joi = require("joi");
const { MOBILE_APK_ROLE_CODES } = require("../../constants/mobileApkRoles");

const uuid = Joi.string().uuid();

const validate = (schema, source = "body") => (req, res, next) => {
  const { error } = schema.validate(req[source], { abortEarly: false });
  if (error) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: error.details.map((e) => e.message),
    });
  }
  next();
};

const assignApkRoleSchema = Joi.object({
  apk_role: Joi.string()
    .valid(...MOBILE_APK_ROLE_CODES)
    .required()
    .messages({
      "any.only": "apk_role must be admin, event_manager, or agent",
    }),
});

const listUsersQuerySchema = Joi.object({
  apk_role: Joi.string()
    .valid(...MOBILE_APK_ROLE_CODES, "unassigned")
    .optional(),
  search: Joi.string().max(200).optional().allow(""),
  is_active: Joi.alternatives()
    .try(Joi.boolean(), Joi.string().valid("true", "false"))
    .optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(500).optional(),
});

module.exports = {
  validateAssignApkRole: validate(assignApkRoleSchema),
  validateListUsersQuery: validate(listUsersQuerySchema, "query"),
};
