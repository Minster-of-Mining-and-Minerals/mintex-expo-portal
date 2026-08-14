const Joi = require("joi");
const { validate: isUuid } = require("uuid");
const {
  ATTENDANCE_CODE_LENGTH,
  ATTENDANCE_CODE_PATTERN,
  normalizeAttendanceCode,
} = require("../../utils/attendanceCode");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");

const mobileCheckInByCodeSchema = Joi.object({
  code: Joi.string()
    .required()
    .custom((value, helpers) => {
      const normalized = normalizeAttendanceCode(value);
      if (!ATTENDANCE_CODE_PATTERN.test(normalized)) {
        return helpers.error("code.pattern");
      }
      return normalized;
    })
    .messages({
      "string.empty": "Attendance code is required.",
      "code.pattern": "Attendance code must be exactly 4 digits (0–9).",
    }),
  sessionId: Joi.string()
    .required()
    .custom((value, helpers) => {
      if (!isUuid(value)) return helpers.error("sessionId.invalid");
      return value;
    })
    .messages({
      "any.required": "Session ID is required.",
      "string.empty": "Session ID is required.",
      "sessionId.invalid": "Invalid session id.",
    }),
  deviceInfo: Joi.string().allow(null, "").optional(),
});

const mobileCheckInByQrSchema = Joi.object({
  qrToken: Joi.string().required().messages({
    "string.empty": "QR token is required.",
  }),
  deviceInfo: Joi.string().allow(null, "").optional(),
});

function validateMobileCheckInByCode(req, res, next) {
  const { error, value } = mobileCheckInByCodeSchema.validate(req.body, {
    abortEarly: true,
    stripUnknown: true,
  });
  if (error) {
    return sendMobileError(
      res,
      400,
      "validation_error",
      error.details[0].message
    );
  }
  req.body = value;
  next();
}

function validateMobileCheckInByQr(req, res, next) {
  const { error, value } = mobileCheckInByQrSchema.validate(req.body, {
    abortEarly: true,
    stripUnknown: true,
  });
  if (error) {
    return sendMobileError(
      res,
      400,
      "validation_error",
      error.details[0].message
    );
  }
  req.body = value;
  next();
}

module.exports = {
  validateMobileCheckInByCode,
  validateMobileCheckInByQr,
};
