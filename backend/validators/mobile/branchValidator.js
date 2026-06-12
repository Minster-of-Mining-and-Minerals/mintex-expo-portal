const Joi = require("joi");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");

const createBranchSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  location: Joi.string().trim().max(500).allow("").optional(),
});

const updateBranchSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  location: Joi.string().trim().max(500).allow("").optional(),
  enabled: Joi.boolean().optional(),
}).min(1);

function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      const message = error.details[0]?.message ?? "Invalid request.";
      return sendMobileError(res, 400, "validation_error", message);
    }
    next();
  };
}

module.exports = {
  validateCreateBranch: validate(createBranchSchema),
  validateUpdateBranch: validate(updateBranchSchema),
};
