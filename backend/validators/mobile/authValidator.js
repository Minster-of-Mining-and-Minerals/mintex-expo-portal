const Joi = require("joi");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});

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
  validateMobileLogin: validate(loginSchema),
  validateMobileForgotPassword: validate(forgotPasswordSchema),
  validateMobileChangePassword: validate(changePasswordSchema),
};
