const Joi = require("joi");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");

const mobileRole = Joi.string().valid("system_admin", "event_manager", "agent");

const createUserSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  email: Joi.string().email().required(),
  gender: Joi.string().valid("MALE", "FEMALE").optional(),
  phone: Joi.string().trim().max(50).allow("", null).optional(),
  role: mobileRole.required(),
  assignedBranchId: Joi.string().uuid().allow(null).optional(),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).optional(),
  gender: Joi.string().valid("MALE", "FEMALE").optional(),
  phone: Joi.string().trim().max(50).allow("", null).optional(),
  assignedBranchId: Joi.string().uuid().optional(),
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
  validateCreateUser: validate(createUserSchema),
  validateUpdateUser: validate(updateUserSchema),
};
