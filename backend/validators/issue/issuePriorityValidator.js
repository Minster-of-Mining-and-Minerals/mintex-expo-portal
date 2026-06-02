"use strict";

const Joi = require("joi");

const uuid = Joi.string().uuid();
const reopenAfterUnits = ["HOUR", "DAY", "WEEK"];
const escalationModes = [
  "NORMAL_FLOW",
  "DIRECT_TO_PARENT",
  "DIRECT_TO_TOP_DEPARTMENT",
  "DIRECT_TO_TOP_STRUCTURE",
  "DIRECT_TO_SPECIFIC_DEPARTMENT",
  "DIRECT_TO_SPECIFIC_STRUCTURE",
];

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

const priorityBody = {
  name: Joi.string().max(120).required(),
  code: Joi.string().max(60).required(),
  color: Joi.string().max(32).optional(),
  description: Joi.string().optional().allow("", null),
  escalation_mode: Joi.string().valid(...escalationModes).optional(),
  auto_escalate_enabled: Joi.boolean().optional(),
  target_structure_id: uuid.optional().allow(null),
  target_department_id: uuid.optional().allow(null),
  max_department_levels_to_skip: Joi.number().integer().min(0).optional(),
  max_structure_levels_to_skip: Joi.number().integer().min(0).optional(),
  sla_hours: Joi.number().integer().min(1).optional().allow(null),
  auto_escalate_after_hours: Joi.number().integer().min(1).optional().allow(null),
  require_approval_before_close: Joi.boolean().optional(),
  require_top_department_review: Joi.boolean().optional(),
  require_structure_admin_approval: Joi.boolean().optional(),
  reopen_after_value: Joi.number().integer().min(1).optional().allow(null),
  reopen_after_unit: Joi.string()
    .valid(...reopenAfterUnits)
    .optional()
    .allow(null),
  is_active: Joi.boolean().optional(),
  sort_order: Joi.number().integer().optional(),
};

const reopenWindowRule = (obj, helpers) => {
  const { reopen_after_value: v, reopen_after_unit: u } = obj;
  const hasValue = v != null && v !== "";
  const hasUnit = u != null && u !== "";
  if (hasValue !== hasUnit) {
    return helpers.error("any.custom", {
      message:
        "Reopen waiting period requires both value and unit, or leave both empty.",
    });
  }
  return obj;
};

const createSchema = Joi.object(priorityBody).custom(reopenWindowRule);
const updateSchema = Joi.object(priorityBody)
  .fork(["name", "code"], (s) => s.optional())
  .custom(reopenWindowRule);

const reorderSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        priority_id: uuid.required(),
        sort_order: Joi.number().integer().required(),
      })
    )
    .min(1)
    .required(),
});

const priorityConfigSchema = Joi.object({
  name: Joi.string().optional(),
  code: Joi.string().optional(),
  escalation_mode: Joi.string().valid(...escalationModes).optional(),
  auto_escalate_enabled: Joi.boolean().optional(),
  target_structure_id: uuid.optional().allow(null, ""),
  target_department_id: uuid.optional().allow(null, ""),
  max_department_levels_to_skip: Joi.number().integer().min(0).optional(),
  max_structure_levels_to_skip: Joi.number().integer().min(0).optional(),
  sla_hours: Joi.number().integer().min(1).optional().allow(null),
  auto_escalate_after_hours: Joi.number().integer().min(1).optional().allow(null),
  require_approval_before_close: Joi.boolean().optional(),
  require_top_department_review: Joi.boolean().optional(),
  require_structure_admin_approval: Joi.boolean().optional(),
  reopen_after_value: Joi.number().integer().min(1).optional().allow(null),
  reopen_after_unit: Joi.string()
    .valid(...reopenAfterUnits)
    .optional()
    .allow(null),
});

const previewSchema = Joi.object({
  structure_id: uuid.required(),
  department_id: uuid.required(),
  priority_id: uuid.optional(),
  priority_config: priorityConfigSchema.optional(),
});

module.exports = {
  validateCreatePriority: validate(createSchema),
  validateUpdatePriority: validate(updateSchema),
  validateReorder: validate(reorderSchema),
  validatePreview: validate(previewSchema),
};
