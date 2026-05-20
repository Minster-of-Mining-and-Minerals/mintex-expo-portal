"use strict";

const Joi = require("joi");

const uuid = Joi.string().uuid();

const guidelineItemSchema = Joi.object({
  text: Joi.string().max(2000).required(),
  sub: Joi.array().items(Joi.string().max(2000)).optional(),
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

const bodySchema = {
  title: Joi.string().max(200).required(),
  intro: Joi.string().max(5000).optional().allow("", null),
  items: Joi.array().items(guidelineItemSchema).min(1).required(),
  sort_order: Joi.number().integer().min(0).optional(),
  is_active: Joi.boolean().optional(),
};

const createSchema = Joi.object(bodySchema);
const updateSchema = Joi.object({
  title: Joi.string().max(200).optional(),
  intro: Joi.string().max(5000).optional().allow("", null),
  items: Joi.array().items(guidelineItemSchema).min(1).optional(),
  sort_order: Joi.number().integer().min(0).optional(),
  is_active: Joi.boolean().optional(),
});

const reorderSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        guideline_id: uuid.required(),
        sort_order: Joi.number().integer().required(),
      })
    )
    .min(1)
    .required(),
});

module.exports = {
  validateCreateGuideline: validate(createSchema),
  validateUpdateGuideline: validate(updateSchema),
  validateReorder: validate(reorderSchema),
};
