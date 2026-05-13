const Joi = require("joi");

const checkInByQRSchema = Joi.object({
    qr_token: Joi.string().required().messages({
        "string.empty": "QR token is required.",
    }),
    device_info: Joi.string().allow(null, "").optional(),
    ip_address: Joi.string().ip().allow(null, "").optional(),
});

const checkInByCodeSchema = Joi.object({
    attendance_code: Joi.string().required().messages({
        "string.empty": "Attendance code is required.",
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
    const { error } = checkInByCodeSchema.validate(req.body, { abortEarly: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
        });
    }
    next();
};
