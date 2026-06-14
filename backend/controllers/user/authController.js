const db = require("../../models");
const {
  User,
  Role,
  RolePermission,
  Permission,
  PermissionGroup,
  Structure,
  Department,
  Attachment,
} = db;
const {
  formatUserWithProfileImage,
  getProfileImageInclude,
} = require("../../utils/userProfileImage");
const {
  getUserWithPermissionSources,
  collectPermissionKeysFromUser,
} = require("../../utils/userPermissions");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email },
      include: [
        { model: Structure, as: "structure" },
        getProfileImageInclude(Attachment),
      ],
    });

    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    if (!user.is_active)
      return res
        .status(403)
        .json({ success: false, message: "User is inactive" });

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });

    // ===== Generate JWT Token (lean - no roles/permissions to avoid cookie bloat) =====
    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        is_first_logged_in: user.is_first_logged_in,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    // Update last login
    await User.update(
      { last_login_at: new Date() },
      { where: { user_id: user.user_id } }
    );

    const userPayload = formatUserWithProfileImage(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      data: {
        user: {
          user_id: userPayload.user_id,
          full_name: userPayload.full_name,
          gender: userPayload.gender,
          email: userPayload.email,
          phone_number: userPayload.phone_number,
          profile_image: userPayload.profile_image,
          profile_image_attachment_id: userPayload.profile_image_attachment_id,
          is_first_logged_in: userPayload.is_first_logged_in,
          structure_id: userPayload.structure_id ?? null,
          structure: user.structure ? user.structure : [],
          apk_role: userPayload.apk_role ?? null,
        },
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Logout
const logout = async (req, res) => {
  try {
    res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get current user profile (lean)
const getMe = async (req, res) => {
  try {
    const user = await getUserWithPermissionSources(req.user.user_id, {
      attributes: [
        "user_id",
        "full_name",
        "gender",
        "email",
        "phone_number",
        "profile_image_attachment_id",
        "is_first_logged_in",
        "structure_id",
        "department_id",
        "apk_role",
      ],
      extraIncludes: [
        { model: Structure, as: "structure", attributes: ["structure_id", "name"] },
        {
          model: Department,
          as: "department",
          attributes: ["department_id", "name"],
          required: false,
        },
        {
          model: db.MobileApkRole,
          as: "mobileApkRole",
          attributes: ["code", "display_name"],
          required: false,
        },
        getProfileImageInclude(Attachment),
      ],
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const userPayload = formatUserWithProfileImage(user);

    return res.status(200).json({
      success: true,
      data: {
        user: {
          user_id: userPayload.user_id,
          full_name: userPayload.full_name,
          gender: userPayload.gender,
          email: userPayload.email,
          phone_number: userPayload.phone_number,
          profile_image: userPayload.profile_image,
          profile_image_attachment_id: userPayload.profile_image_attachment_id,
          is_first_logged_in: userPayload.is_first_logged_in,
          structure_id: userPayload.structure_id ?? null,
          department_id: userPayload.department_id ?? null,
          structure: user.structure ? user.structure : null,
          department: user.department
            ? {
                department_id: user.department.department_id,
                name: user.department.name,
              }
            : null,
          apk_role: userPayload.apk_role ?? null,
          mobile_apk_role: user.mobileApkRole
            ? {
                code: user.mobileApkRole.code,
                display_name: user.mobileApkRole.display_name,
              }
            : null,
        },
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get current user's roles and aggregated permissions
const getMyPermissions = async (req, res) => {
  try {
    const user = await getUserWithPermissionSources(req.user.user_id);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const permissionsSet = collectPermissionKeysFromUser(user);

    return res.status(200).json({
      success: true,
      data: {
        permissions: Array.from(permissionsSet).map((p) => p.toUpperCase()),
        roles: user.roles?.map((r) => r.name) || [],
        apk_role: user.apk_role ?? null,
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

module.exports = { login, logout, getMe, getMyPermissions };
