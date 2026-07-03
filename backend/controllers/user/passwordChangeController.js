const bcrypt = require("bcrypt");
const { User } = require("../../models");

async function applyPasswordChange(user, body, transaction) {
  const { current_password, new_password, confirm_password, confirm_change } =
    body;

  if (!current_password || !new_password || !confirm_password) {
    return {
      status: 400,
      body: {
        success: false,
        message: "Current, new, and confirm passwords are required",
      },
    };
  }

  if (confirm_change !== true) {
    return {
      status: 400,
      body: {
        success: false,
        message:
          "Password change not confirmed. Please confirm before proceeding.",
      },
    };
  }

  if (new_password !== confirm_password) {
    return {
      status: 400,
      body: {
        success: false,
        message: "New password and confirm password do not match",
      },
    };
  }

  const isMatch = await bcrypt.compare(current_password, user.password);
  if (!isMatch) {
    return {
      status: 400,
      body: { success: false, message: "Incorrect current password" },
    };
  }

  const isSame = await bcrypt.compare(new_password, user.password);
  if (isSame) {
    return {
      status: 400,
      body: {
        success: false,
        message: "New password cannot be same as old password",
      },
    };
  }

  const hashedPassword = await bcrypt.hash(new_password, 10);
  await user.update(
    {
      password: hashedPassword,
      password_changed_at: new Date(),
      is_first_logged_in: false,
      updated_at: new Date(),
    },
    { transaction }
  );

  return {
    status: 200,
    body: {
      success: true,
      message: "Password changed successfully",
    },
  };
}

exports.changePassword = async (req, res) => {
  const t = await User.sequelize.transaction();
  try {
    const userId = req.user.user_id;

    const user = await User.findOne({
      where: { user_id: userId, is_active: true },
      transaction: t,
    });
    if (!user) {
      await t.rollback();
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const result = await applyPasswordChange(user, req.body, t);
    if (result.status !== 200) {
      await t.rollback();
      return res.status(result.status).json(result.body);
    }

    await t.commit();
    return res.status(result.status).json(result.body);
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Error changing password",
      error: error.message,
    });
  }
};

/** Public credential-based change (first login / auth pages — no JWT required). */
exports.changePasswordWithCredentials = async (req, res) => {
  const t = await User.sequelize.transaction();
  try {
    const { email } = req.body;

    if (!email) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({
      where: { email, is_active: true },
      transaction: t,
    });

    if (!user) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Incorrect current password",
      });
    }

    const result = await applyPasswordChange(user, req.body, t);
    if (result.status !== 200) {
      await t.rollback();
      return res.status(result.status).json(result.body);
    }

    await t.commit();
    return res.status(result.status).json(result.body);
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Change password (credentials) error:", error);
    return res.status(500).json({
      success: false,
      message: "Error changing password",
      error: error.message,
    });
  }
};
