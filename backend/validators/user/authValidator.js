const Joi = require("joi");


const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Must be a valid email",
    "any.required": "Email is required",
  }),
  password: Joi.string().min(6).required().messages({
    "string.min": "Password must be at least 6 characters long",
    "any.required": "Password is required",
  }),
});


const logoutSchema = Joi.object({
  token: Joi.string().required().messages({
    "any.required": "Token is required for logout",
  }),
});

const changePasswordWithCredentialsSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Must be a valid email",
    "any.required": "Email is required",
  }),
  current_password: Joi.string().min(1).required().messages({
    "any.required": "Current password is required",
  }),
  new_password: Joi.string().min(8).required().messages({
    "string.min": "New password must be at least 8 characters long",
    "any.required": "New password is required",
  }),
  confirm_password: Joi.string().valid(Joi.ref("new_password")).required().messages({
    "any.only": "New password and confirm password do not match",
    "any.required": "Confirm password is required",
  }),
  confirm_change: Joi.boolean().valid(true).required().messages({
    "any.only": "Password change not confirmed",
    "any.required": "Password change not confirmed",
  }),
});


exports.validateLogin = (req, res, next) => {
  const { error } = loginSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      errors: error.details.map((err) => err.message),
    });
  }
  next();
};


exports.validateLogout = (req, res, next) => {
  const { error } = logoutSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      errors: error.details.map((err) => err.message),
    });
  }
  next();
};

exports.validateChangePasswordWithCredentials = (req, res, next) => {
  const { error } = changePasswordWithCredentialsSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.details[0]?.message || "Invalid request",
    });
  }
  next();
};