"use strict";

const Joi = require("joi");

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

const createGroupComplaintSchema = Joi.object({
  customer_full_name: Joi.string().max(180).required(),
  customer_phone_number: Joi.string().max(50).required(),
  issue_category_id: uuid.required(),
  reason: Joi.string().required(),
  priority_id: Joi.forbidden().messages({
    "any.unknown": "Priority does not apply to group complaints",
  }),
  attachment_ids: Joi.array().items(uuid).min(1).max(20).required(),
});

const updateStatusSchema = Joi.object({
  status: Joi.string().valid("OPEN", "IN_PROGRESS").required(),
  note: Joi.string().optional().allow("", null),
});

const resolveSchema = Joi.object({
  action_taken: Joi.string().required(),
  note: Joi.string().optional().allow("", null),
  attachment_ids: Joi.array().items(uuid).max(20).optional(),
});

const listQuerySchema = Joi.object({
  status: Joi.string()
    .valid(
      "OPEN",
      "IN_PROGRESS",
      "ASSIGNED",
      "ESCALATED",
      "RESOLVED",
      "REOPENED",
      "CLOSED",
      "PENDING"
    )
    .optional(),
  priority_id: uuid.optional(),
  search: Joi.string().max(200).optional().allow(""),
  raised_by_user_id: uuid.optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
});

const handlersQuerySchema = Joi.object({
  search: Joi.string().max(200).optional().allow(""),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
});

module.exports = {
  validateCreateGroupComplaint: validate(createGroupComplaintSchema),
  validateUpdateStatus: validate(updateStatusSchema),
  validateResolve: validate(resolveSchema),
  validateListQuery: validate(listQuerySchema, "query"),
  validateHandlersQuery: validate(handlersQuerySchema, "query"),
};
