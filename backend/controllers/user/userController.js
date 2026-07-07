const {
  User,
  Role,
  UserRoles,
  sequelize,
  Structure,
  Department,
  PermissionGroup,
  Attachment,
  UserAttachment,
} = require("../../models");
const {
  syncUserProfileImage,
  formatUserWithProfileImage,
  getProfileImageInclude,
} = require("../../utils/userProfileImage");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const bcrypt = require("bcrypt");
const { generateRandomPassword } = require("../../utils/password");
const NotificationService = require("../../services/notifications/NotificationService");
const {
  sendAccountCredentialsIfEligible,
} = require("../../services/userAccountCredentialsService");
const { DEFAULT_APP_NAME } = require("../../utils/organizationBranding");
const { canAssignRoleToUser } = require("../../utils/roleAccessScope");
const {
  applyUserListScope,
  assertUserStructureInScope,
} = require("../../utils/structureScopeAccess");
const {
  parsePagination,
  buildMeta,
  buildSearchCondition,
  mergeWhere,
} = require("../../utils/pagination");


const createUser = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { full_name, email, role_ids, phone_number, structure_id, department_id, gender } =
      req.body;

    // ====== Check existing email ======
    const existingUser = await User.findOne({
      where: { email },
      transaction: t,
    });
    if (existingUser) {
      await t.rollback();
      return res
        .status(400)
        .json({ success: false, message: "User already exists." });
    }


    // ====== MULTIPLE ROLE VALIDATION ======
    if (role_ids && Array.isArray(role_ids) && role_ids.length > 0) {
      const roles = await Role.findAll({
        where: { role_id: role_ids },
        transaction: t,
      });

      if (roles.length !== role_ids.length) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "One or more provided role IDs are invalid.",
        });
      }

      if (req.user) {
        const targetStub = { structure_id: structure_id ?? null };
        for (const r of roles) {
          if (!canAssignRoleToUser(req.user, targetStub, r.toJSON())) {
            await t.rollback();
            return res.status(403).json({
              success: false,
              message: `You are not allowed to assign the role "${r.name}".`,
            });
          }
        }
      }
    }

    const effectiveDepartmentId = department_id || null;

    if (effectiveDepartmentId) {
      if (!structure_id) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Select a structure before assigning a department.",
        });
      }
      const dept = await Department.findOne({
        where: {
          department_id: effectiveDepartmentId,
          structure_id,
          is_active: true,
        },
        transaction: t,
      });
      if (!dept) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message:
            "Department must belong to the selected structure and be active.",
        });
      }
    }

    // ====== Generate password ======
    const password = generateRandomPassword();
    const hashedPassword = await bcrypt.hash(password, 10);

    // ====== Create User ======
    const user = await User.create(
      {
        user_id: uuidv4(),
        full_name,
        gender,
        email,
        password: hashedPassword,
        phone_number,
        is_first_logged_in: true,
        is_active: true,
        structure_id,
        department_id: effectiveDepartmentId,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // =======================================================
    // 🔵 MULTIPLE ROLE ASSIGNMENT
    // =======================================================
    if (role_ids && Array.isArray(role_ids) && role_ids.length > 0) {
      const roleAssignments = role_ids.map((rid) => ({
        user_role_id: uuidv4(),
        user_id: user.user_id,
        role_id: rid,
        assigned_by: req.user?.user_id || null,
        assigned_at: new Date(),
        is_active: true,
      }));

      await UserRoles.bulkCreate(roleAssignments, { transaction: t });
    }

    await t.commit();

    try {
      await sendAccountCredentialsIfEligible(user.user_id, {
        plainPassword: password,
        createdBy: req.user?.user_id,
      });
    } catch (notifyError) {
      console.error("Error sending account credentials on user create:", notifyError);
    }

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error creating user:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// =============== Update user ===============
const updateUser = async (req, res) => {
  // console.log("update user reached")

  const t = await sequelize.transaction();
  try {
    const { id: user_id } = req.params;
    const {
      full_name,
      email,
      phone_number,
      gender,
      is_active,
      role_ids,
      structure_id,
      department_id,
      profile_image_attachment_id,
    } = req.body;

    // ====== Find user ======
    const user = await User.findByPk(user_id, { transaction: t });
    console.log("user: ", user, "user_idL ", user_id, req.params);
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // ====== Check for email duplication ======
    if (email && email !== user.email) {
      const existingEmail = await User.findOne({
        where: { email },
        transaction: t,
      });
      if (existingEmail) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Email is already in use by another user.",
        });
      }
    }


    const effectiveStructureId =
      structure_id !== undefined ? structure_id : user.structure_id;

    let effectiveDepartmentId =
      department_id !== undefined ? department_id || null : user.department_id;

    if (effectiveDepartmentId) {
      const dept = await Department.findOne({
        where: {
          department_id: effectiveDepartmentId,
          structure_id: effectiveStructureId,
          is_active: true,
        },
        transaction: t,
      });
      if (!dept) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message:
            "Department must belong to the user's structure and be active.",
        });
      }
    }

    if (
      structure_id !== undefined &&
      structure_id !== user.structure_id &&
      effectiveDepartmentId
    ) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Clear department assignment before moving user to another structure.",
      });
    }

    // ====== Update user ======
    await user.update(
      {
        full_name: full_name ?? user.full_name,
        gender: gender ?? user.gender,
        email: email ?? user.email,
        phone_number: phone_number ?? user.phone_number,
        is_active: is_active ?? user.is_active,
        structure_id: effectiveStructureId,
        department_id: effectiveDepartmentId,
        updated_at: new Date(),
      },
      { transaction: t }
    );

    // ====== Update roles if provided ======
    if (role_ids && Array.isArray(role_ids)) {
      // Validate roles exist
      const roles = await Role.findAll({
        where: { role_id: role_ids },
        transaction: t,
      });
      if (roles.length !== role_ids.length) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "One or more provided role IDs are invalid.",
        });
      }

      const effectiveStructureId =
        structure_id !== undefined ? structure_id : user.structure_id;

      if (req.user) {
        const targetStub = { structure_id: effectiveStructureId ?? null };
        for (const r of roles) {
          if (!canAssignRoleToUser(req.user, targetStub, r.toJSON())) {
            await t.rollback();
            return res.status(403).json({
              success: false,
              message: `You are not allowed to assign the role "${r.name}".`,
            });
          }
        }
      }

      // Delete old roles
      await UserRoles.destroy({
        where: { user_id },
        transaction: t,
      });

      // Assign new roles
      const roleAssignments = role_ids.map((rid) => ({
        user_role_id: uuidv4(),
        user_id,
        role_id: rid,
        assigned_by: req.user?.user_id || null,
        assigned_at: new Date(),
        is_active: true,
      }));
      await UserRoles.bulkCreate(roleAssignments, { transaction: t });
    }

    if (profile_image_attachment_id !== undefined) {
      try {
        await syncUserProfileImage(
          user,
          profile_image_attachment_id || null,
          { UserAttachment, Attachment },
          t
        );
      } catch (syncErr) {
        if (syncErr.code === "ATTACHMENT_NOT_FOUND") {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: "Profile image attachment not found.",
          });
        }
        throw syncErr;
      }
    }

    await t.commit();

    if (role_ids && Array.isArray(role_ids)) {
      try {
        await sendAccountCredentialsIfEligible(user_id, {
          createdBy: req.user?.user_id,
        });
      } catch (notifyError) {
        console.error(
          "Error sending account credentials on user role update:",
          notifyError
        );
      }
    }

    const updated = await User.findByPk(user_id, {
      include: [
        { model: Role, as: "roles", through: { attributes: [] } },
        { model: Structure, as: "structure" },
        {
          model: Department,
          as: "department",
          attributes: ["department_id", "name"],
        },
        { model: PermissionGroup, as: "permissionGroups", through: { attributes: [] } },
        getProfileImageInclude(Attachment),
      ],
    });

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: formatUserWithProfileImage(updated),
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Error updating user:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============Get all users=====================
const getUsers = async (req, res) => {
  try {
    const {
      is_active,
      search,
      structure_id,
      department_id,
      department_assignment,
      page: pageQuery,
      limit: limitQuery,
    } = req.query;

    const { page, limit, offset } = parsePagination(req.query);

    let whereClause = {};

    if (is_active !== undefined && is_active !== "") {
      whereClause.is_active = is_active === "true";
    }
    if (structure_id) whereClause.structure_id = structure_id;

    if (department_id) {
      whereClause.department_id = department_id;
    } else if (department_assignment === "assigned") {
      whereClause.department_id = { [Op.ne]: null };
    } else if (department_assignment === "unassigned") {
      whereClause.department_id = null;
      whereClause.structure_id = structure_id
        ? structure_id
        : { [Op.ne]: null };
    }

    whereClause = mergeWhere(
      whereClause,
      buildSearchCondition(search, ["full_name", "email", "phone_number"], Op)
    );

    whereClause = await applyUserListScope(whereClause, req.query, req.user);

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Structure,
          as: "structure",
        },
        {
          model: Department,
          as: "department",
          attributes: ["department_id", "name"],
        },
        getProfileImageInclude(Attachment),
      ],
      order: [["created_at", "DESC"]],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: users.map((u) => formatUserWithProfileImage(u)),
      meta: buildMeta(count, page, limit),
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch users.",
      error: error.message,
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id: user_id } = req.params;

    console.log("user_id: ", user_id);

    // ====== Find user with relations ======
    const user = await User.findByPk(user_id, {
      include: [
        {
          model: Role,
          as: "roles",
          through: { attributes: [] },
        },
        {
          model: Structure,
          as: "structure",
        },
        {
          model: Department,
          as: "department",
          attributes: ["department_id", "name"],
          required: false,
        },
        {
          model: PermissionGroup,
          as: "permissionGroups",
          through: { attributes: [] },
        },
        getProfileImageInclude(Attachment),
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await assertUserStructureInScope(user.structure_id, req.user);

    return res.status(200).json({
      success: true,
      message: "User fetched successfully.",
      data: formatUserWithProfileImage(user),
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch user.",
      error: error.message,
    });
  }
};

const deleteUser = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    if (!isUuid(id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid user ID format.",
      });
    }

    const user = await User.findByPk(id, { transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Soft delete (deactivate)
    await user.update(
      { is_active: false, updated_at: new Date() },
      { transaction: t }
    );
    await t.commit();

    return res.status(200).json({
      success: true,
      message: "User deactivated successfully.",
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      success: false,
      message: "Error deactivating user",
      error: error.message,
    });
  }
};
const toggleUserActiveStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { is_active } = req.body; // expect boolean true/false

    if (!isUuid(id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid user ID format.",
      });
    }

    if (typeof is_active !== "boolean") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "is_active must be a boolean value.",
      });
    }

    const user = await User.findByPk(id, { transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await user.update(
      { is_active, updated_at: new Date() },
      { transaction: t }
    );
    await t.commit();

    return res.status(200).json({
      success: true,
      message: `User ${is_active ? "activated" : "deactivated"} successfully.`,
      data: { user_id: id, is_active },
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      success: false,
      message: "Error toggling user status",
      error: error.message,
    });
  }
};

const resetUserPassword = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    if (!isUuid(id)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid user ID format.",
      });
    }

    const user = await User.findByPk(id, { transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Generate and hash new password
    const newPassword = generateRandomPassword();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await user.update(
      {
        password: hashedPassword,
        is_first_logged_in: false,
        account_credentials_sent_at: user.account_credentials_sent_at || new Date(),
        updated_at: new Date(),
      },
      { transaction: t }
    );

    await t.commit();

    // Send email notification
    await NotificationService.send({
      type: "ADMIN_PASSWORD_RESET",
      recipient: user.email,
      phone: user.phone_number || undefined,
      subject: `Password Reset - ${process.env.APP_NAME || DEFAULT_APP_NAME}`,
      message: `Dear ${user.full_name},\nYour password has been reset successfully.\nEmail: ${user.email}\nNew Temporary Password: ${newPassword}\nPlease change your password after logging in.`,
      createdBy: req.user?.user_id,
    });

    return res.status(200).json({
      success: true,
      message:
        "Password reset successfully. The new password has been sent via email.",
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      success: false,
      message: "Error resetting user password",
      error: error.message,
    });
  }
};

const getProfile = async (req, res) => {
  try {
    if (!req.user?.user_id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const userId = req.user.user_id;

    const user = await User.findOne({
      where: { user_id: userId },
      attributes: [
        "user_id",
        "full_name",
        "gender",
        "email",
        "phone_number",
        "profile_image_attachment_id",
        "is_first_logged_in",
        "last_login_at",
        "password_changed_at",
        "is_active",
        "structure_id",
        "department_id",
        "created_at",
        "updated_at",
      ],
      include: [
        {
          model: Structure,
          as: "structure",
          attributes: ["structure_id", "name", "parent_id", "level"],
        },
        {
          model: Department,
          as: "department",
          attributes: ["department_id", "name", "parent_id", "level"],
          required: false,
        },
        getProfileImageInclude(Attachment),
      ],
    });

    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    return res.status(200).json({
      success: true,
      data: formatUserWithProfileImage(user),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  toggleUserActiveStatus,
  resetUserPassword,
  getProfile,
};
