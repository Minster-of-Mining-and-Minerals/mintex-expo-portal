const Joi = require("joi");
const {
  ATTENDANCE_CODE_LENGTH,
  ATTENDANCE_CODE_PATTERN,
  normalizeAttendanceCode,
} = require("../../utils/attendanceCode");

const checkInByQRSchema = Joi.object({
  qr_token: Joi.string().required().messages({
    "string.empty": "QR token is required.",
  }),
  device_info: Joi.string().allow(null, "").optional(),
  ip_address: Joi.string().ip().allow(null, "").optional(),
});

const checkInByCodeSchema = Joi.object({
  attendance_code: Joi.string()
    .required()
    .custom((value, helpers) => {
      const normalized = normalizeAttendanceCode(value);
      if (normalized.length !== ATTENDANCE_CODE_LENGTH) {
        return helpers.error("attendance_code.length");
      }
      if (!ATTENDANCE_CODE_PATTERN.test(normalized)) {
        return helpers.error("attendance_code.pattern");
      }
      return normalized;
    })
    .messages({
      "string.empty": "Attendance code is required.",
      "attendance_code.length": `Attendance code must be exactly ${ATTENDANCE_CODE_LENGTH} characters.`,
      "attendance_code.pattern":
        "Attendance code must use uppercase letters and numbers (excluding 0, O, 1, I).",
    }),
  device_info: Joi.string().allow(null, "").optional(),
  ip_address: Joi.string().ip().allow(null, "").optional(),
});

exports.validateCheckInByQR = (req, res, next) => {
  const { error } = checkInByQRSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.details[0].message,
    });
  }
  next();
};

exports.validateCheckInByCode = (req, res, next) => {
  const { error, value } = checkInByCodeSchema.validate(req.body, {
    abortEarly: true,
  });
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.details[0].message,
    });
  }
  req.body = value;
  next();
};
