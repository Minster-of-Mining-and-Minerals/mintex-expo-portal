const Joi = require("joi");

const uuid = Joi.string().guid({ version: "uuidv4" });

const createDepartmentSchema = Joi.object({
  structure_id: uuid.required().messages({
    "any.required": "structure_id is required",
  }),
  name: Joi.string().trim().min(2).max(255).required(),
  parent_id: uuid.allow(null, "").optional(),
  level: Joi.number().integer().min(1).optional(),
  is_active: Joi.boolean().optional(),
});

const updateDepartmentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).optional(),
  parent_id: uuid.allow(null, "").optional(),
  level: Joi.number().integer().min(1).optional(),
  is_active: Joi.boolean().optional(),
}).min(1);

const assignUsersSchema = Joi.object({
  department_id: uuid.required(),
  user_ids: Joi.array().items(uuid).min(1).required(),
});

const removeUserSchema = Joi.object({
  user_id: uuid.required(),
});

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

module.exports = {
  validateCreateDepartment: validate(createDepartmentSchema),
  validateUpdateDepartment: validate(updateDepartmentSchema),
  validateAssignUsers: validate(assignUsersSchema),
  validateRemoveUser: validate(removeUserSchema),
  validateListQuery: validate(
    Joi.object({
      structure_id: uuid.required(),
      parent_id: uuid.optional(),
      is_active: Joi.string().valid("true", "false", "").optional(),
      search: Joi.string().allow("").optional(),
      page: Joi.number().integer().min(1).optional(),
      limit: Joi.number().integer().min(1).max(500).optional(),
    }),
    "query"
  ),
};
