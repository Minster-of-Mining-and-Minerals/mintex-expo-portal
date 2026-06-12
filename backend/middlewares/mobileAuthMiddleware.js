const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { sendMobileError } = require("../utils/mobile/mobileErrors");

const authenticateMobileToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return sendMobileError(
      res,
      401,
      "unauthorized",
      "Access token required."
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findOne({
      where: { user_id: decoded.user_id },
      attributes: [
        "user_id",
        "email",
        "full_name",
        "is_active",
        "apk_role",
        "structure_id",
        "department_id",
      ],
    });

    if (!user || !user.is_active) {
      return sendMobileError(
        res,
        403,
        "account_disabled",
        "User not found or inactive."
      );
    }

    req.user = {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
      apk_role: user.apk_role ?? null,
      structure_id: user.structure_id ?? null,
      department_id: user.department_id ?? null,
    };

    next();
  } catch (error) {
    console.error("Mobile auth middleware error:", error);
    return sendMobileError(
      res,
      401,
      "invalid_token",
      "Invalid or expired token."
    );
  }
};

const requireMobileApkRole = (req, res, next) => {
  if (!req.user?.apk_role) {
    return sendMobileError(
      res,
      403,
      "account_not_mobile",
      "This account is not enabled for the mobile app. Contact your administrator."
    );
  }
  next();
};

const authenticateMobile = [authenticateMobileToken, requireMobileApkRole];

module.exports = {
  authenticateMobileToken,
  requireMobileApkRole,
  authenticateMobile,
};
