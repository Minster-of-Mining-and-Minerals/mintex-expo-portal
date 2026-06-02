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

const createIssueSchema = Joi.object({
  customer_full_name: Joi.string().max(180).required(),
  customer_phone_number: Joi.string().max(50).required(),
  issue_category_id: uuid.required(),
  reason: Joi.string().required(),
  priority_id: uuid.optional().allow(null),
  attachment_ids: Joi.array().items(uuid).min(1).max(20).required(),
});

const escalateSchema = Joi.object({
  escalation_reason: Joi.string().required(),
  note: Joi.string().optional().allow("", null),
  attachment_ids: Joi.array().items(uuid).max(20).optional(),
});

const assignSchema = Joi.object({
  assignment_type: Joi.string().valid("department", "user").default("department"),
  to_department_id: uuid.when("assignment_type", {
    is: "department",
    then: Joi.required(),
    otherwise: Joi.optional().allow(null),
  }),
  to_user_id: uuid.when("assignment_type", {
    is: "user",
    then: Joi.required(),
    otherwise: Joi.optional().allow(null),
  }),
  note: Joi.string().optional().allow("", null),
});

const unassignNoteSchema = Joi.object({
  note: Joi.string().optional().allow("", null),
});

const unassignUserSchema = Joi.object({
  to_user_id: uuid.required(),
  note: Joi.string().optional().allow("", null),
});

const resolveSchema = Joi.object({
  action_taken: Joi.string().required(),
  note: Joi.string().optional().allow("", null),
  attachment_ids: Joi.array().items(uuid).max(20).optional(),
});

const closeSchema = Joi.object({
  note: Joi.string().optional().allow("", null),
});

const reopenSchema = Joi.object({
  note: Joi.string().optional().allow("", null),
  escalation_reason: Joi.string().optional().allow("", null),
});

const releaseSchema = Joi.object({
  note: Joi.string().optional().allow("", null),
});

const listQuerySchema = Joi.object({
  structure_id: uuid.optional(),
  include_children: Joi.string().valid("true", "false").optional(),
  structure_scope: Joi.string().valid("origin", "tree", "assigned").optional(),
  department_id: uuid.optional(),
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
  raised_by_user_id: uuid.optional(),
  assigned_to_user_id: uuid.optional(),
  current_assigned_department_id: uuid.optional(),
  current_assigned_department_scope: Joi.string()
    .valid("exact", "subtree")
    .optional(),
  current_assigned_structure_id: uuid.optional(),
  search: Joi.string().optional().allow(""),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(500).optional(),
});

module.exports = {
  validateCreateIssue: validate(createIssueSchema),
  validateEscalate: validate(escalateSchema),
  validateAssign: validate(assignSchema),
  validateUnassignNote: validate(unassignNoteSchema),
  validateUnassignUser: validate(unassignUserSchema),
  validateResolve: validate(resolveSchema),
  validateClose: validate(closeSchema),
  validateReopen: validate(reopenSchema),
  validateRelease: validate(releaseSchema),
  validateListQuery: validate(listQuerySchema, "query"),
};
