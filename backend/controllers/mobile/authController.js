const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../../models");
const NotificationService = require("../../services/notifications/NotificationService");
const { DEFAULT_APP_NAME } = require("../../utils/organizationBranding");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const {
  getUserWithPermissionSources,
} = require("../../utils/userPermissions");
const {
  buildMobileUserWithPermissions,
  buildMobileCapabilities,
  getUserPermissionKeys,
} = require("../../utils/mobile/mobilePermissions");

async function findUserForMobileLogin(email) {
  return User.findOne({
    where: { email },
    attributes: [
      "user_id",
      "full_name",
      "email",
      "phone_number",
      "password",
      "is_active",
      "apk_role",
      "structure_id",
      "created_at",
      "is_first_logged_in",
    ],
  });
}

async function loadMobileAuthUser(userId) {
  return getUserWithPermissionSources(userId, {
    attributes: [
      "user_id",
      "full_name",
      "email",
      "phone_number",
      "is_active",
      "apk_role",
      "structure_id",
      "created_at",
    ],
  });
}

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await findUserForMobileLogin(email);

    if (!user) {
      return sendMobileError(
        res,
        404,
        "account_not_found",
        "Account not found."
      );
    }

    if (!user.is_active) {
      return sendMobileError(
        res,
        403,
        "account_disabled",
        "Account is disabled."
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendMobileError(
        res,
        401,
        "bad_credentials",
        "Wrong email or password."
      );
    }

    if (!user.apk_role) {
      return sendMobileError(
        res,
        403,
        "account_not_mobile",
        "This account is not enabled for the mobile app. Contact your administrator."
      );
    }

    const fullUser = await loadMobileAuthUser(user.user_id);
    const mobileUser = buildMobileUserWithPermissions(fullUser);
    if (!mobileUser) {
      return sendMobileError(
        res,
        403,
        "account_not_mobile",
        "This account is not enabled for the mobile app. Contact your administrator."
      );
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        is_first_logged_in: user.is_first_logged_in,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    await User.update(
      { last_login_at: new Date() },
      { where: { user_id: user.user_id } }
    );

    return res.status(200).json({ token, user: mobileUser });
  } catch (error) {
    console.error("Mobile login error:", error);
    return sendMobileError(
      res,
      500,
      "internal_error",
      "Internal server error."
    );
  }
};

const logout = async (_req, res) => {
  // JWT is stateless; client discards the token. No server-side blacklist yet.
  return res.status(204).send();
};

const getMe = async (req, res) => {
  try {
    const user = await loadMobileAuthUser(req.user.user_id);

    if (!user) {
      return sendMobileError(res, 404, "account_not_found", "Account not found.");
    }

    if (!user.is_active) {
      return sendMobileError(
        res,
        403,
        "account_disabled",
        "Account is disabled."
      );
    }

    const mobileUser = buildMobileUserWithPermissions(user);
    if (!mobileUser) {
      return sendMobileError(
        res,
        403,
        "account_not_mobile",
        "This account is not enabled for the mobile app. Contact your administrator."
      );
    }

    return res.status(200).json({ user: mobileUser });
  } catch (error) {
    console.error("Mobile getMe error:", error);
    return sendMobileError(
      res,
      500,
      "internal_error",
      "Internal server error."
    );
  }
};

const getCapabilities = async (req, res) => {
  try {
    const keys = await getUserPermissionKeys(req.user.user_id);
    const permissions = Array.from(keys).sort();
    return res.status(200).json({
      permissions,
      capabilities: buildMobileCapabilities(permissions),
    });
  } catch (error) {
    console.error("Mobile getCapabilities error:", error);
    return sendMobileError(
      res,
      500,
      "internal_error",
      "Internal server error."
    );
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email, is_active: true } });

    if (user) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

      await user.update({
        otp,
        otp_expiry: otpExpiry,
      });

      const subject = `Password Reset OTP - ${process.env.APP_NAME || DEFAULT_APP_NAME}`;
      const text = `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`;

      try {
        await NotificationService.sendSync({
          type: "MOBILE_PASSWORD_RESET_OTP",
          recipient: email,
          phone: user.phone_number || undefined,
          subject,
          message: text,
        });
      } catch (emailError) {
        console.error("Mobile forgot-password notification error:", emailError);
      }
    }

    // Always 204 — do not leak whether the account exists.
    return res.status(204).send();
  } catch (error) {
    console.error("Mobile forgot-password error:", error);
    return res.status(204).send();
  }
};

const changePassword = async (req, res) => {
  const t = await User.sequelize.transaction();
  try {
    const userId = req.user.user_id;
    const { currentPassword, newPassword } = req.body;

    const user = await User.findOne({
      where: { user_id: userId, is_active: true },
      transaction: t,
    });

    if (!user) {
      await t.rollback();
      return sendMobileError(res, 404, "account_not_found", "Account not found.");
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      await t.rollback();
      return sendMobileError(
        res,
        401,
        "bad_credentials",
        "Current password is incorrect."
      );
    }

    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      await t.rollback();
      return sendMobileError(
        res,
        400,
        "weak_password",
        "New password must be different from the current password."
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.update(
      {
        password: hashedPassword,
        password_changed_at: new Date(),
        is_first_logged_in: false,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(204).send();
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Mobile change-password error:", error);
    return sendMobileError(
      res,
      500,
      "internal_error",
      "Internal server error."
    );
  }
};

module.exports = {
  login,
  logout,
  getMe,
  getCapabilities,
  forgotPassword,
  changePassword,
};
