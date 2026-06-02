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

const categoryBody = {
  name: Joi.string().max(120).required(),
  code: Joi.string().max(60).required(),
  description: Joi.string().optional().allow("", null),
  is_active: Joi.boolean().optional(),
  sort_order: Joi.number().integer().optional(),
};

const createSchema = Joi.object(categoryBody);
const updateSchema = Joi.object(categoryBody)
  .fork(["name", "code"], (s) => s.optional());

const reorderSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        issue_category_id: uuid.required(),
        sort_order: Joi.number().integer().required(),
      })
    )
    .min(1)
    .required(),
});

module.exports = {
  validateCreateCategory: validate(createSchema),
  validateUpdateCategory: validate(updateSchema),
  validateReorderCategories: validate(reorderSchema),
};
