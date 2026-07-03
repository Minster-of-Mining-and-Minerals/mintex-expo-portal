"use strict";

const { Op } = require("sequelize");
const {
  User,
  MobileApkRole,
  MobileApkRolePermission,
  Permission,
  Structure,
  Department,
  Attachment,
  sequelize,
} = require("../models");
const {
  parsePagination,
  buildMeta,
  mergeWhere,
  buildSearchCondition,
} = require("../utils/pagination");
const {
  formatUserWithProfileImage,
  getProfileImageInclude,
} = require("../utils/userProfileImage");
const { isValidMobileApkRole } = require("../constants/mobileApkRoles");
const {
  sendAccountCredentialsIfEligible,
  sendAccountCredentialsForUsers,
} = require("./userAccountCredentialsService");
const {
  syncMobileStaffToActiveSchedules,
} = require("./mobileStaffScheduleSyncService");

async function getRoleOrThrow(code) {
  if (!isValidMobileApkRole(code)) {
    const err = new Error("Mobile APK role not found.");
    err.status = 404;
    throw err;
  }
  const role = await MobileApkRole.findByPk(code);
  if (!role) {
    const err = new Error("Mobile APK role not found.");
    err.status = 404;
    throw err;
  }
  return role;
}

async function listMobileApkRoles() {
  const roles = await MobileApkRole.findAll({
    order: [["sort_order", "ASC"], ["display_name", "ASC"]],
  });

  const counts = await User.findAll({
    attributes: [
      "apk_role",
      [User.sequelize.fn("COUNT", User.sequelize.col("user_id")), "member_count"],
    ],
    where: { apk_role: { [Op.ne]: null } },
    group: ["apk_role"],
    raw: true,
  });

  const countMap = new Map(
    counts.map((row) => [row.apk_role, Number(row.member_count) || 0])
  );

  return roles.map((role) => {
    const plain = role.get({ plain: true });
    return {
      ...plain,
      member_count: countMap.get(plain.code) || 0,
    };
  });
}

async function getMobileApkRoleByCode(code) {
  await getRoleOrThrow(code);

  const role = await MobileApkRole.findByPk(code, {
    include: [
      { model: Permission, as: "permissions", through: { attributes: [] } },
      {
        model: User,
        as: "users",
        include: [getProfileImageInclude(Attachment)],
      },
    ],
  });

  const plain = role.get({ plain: true });
  plain.users = (plain.users || []).map((u) => formatUserWithProfileImage(u));
  plain.member_count = plain.users.length;
  return plain;
}

async function updateMobileApkRolePermissions(code, permissionIds = []) {
  await getRoleOrThrow(code);
  const t = await sequelize.transaction();
  try {
    await MobileApkRolePermission.destroy({
      where: { apk_role: code },
      transaction: t,
    });

    if (permissionIds.length > 0) {
      const uniqueIds = [...new Set(permissionIds)];
      const permissions = await Permission.findAll({
        where: { permission_id: uniqueIds, is_active: true },
        transaction: t,
      });
      if (permissions.length !== uniqueIds.length) {
        const err = new Error("One or more permissions are invalid or inactive.");
        err.status = 400;
        throw err;
      }
      await MobileApkRolePermission.bulkCreate(
        uniqueIds.map((permission_id) => ({
          apk_role: code,
          permission_id,
          created_at: new Date(),
        })),
        { transaction: t }
      );
    }

    await t.commit();
    return getMobileApkRoleByCode(code);
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

async function listMobileApkRoleUsers({
  apk_role,
  search,
  is_active,
  page = 1,
  limit = 10,
} = {}) {
  const { page: p, limit: l, offset } = parsePagination({ page, limit });

  let where = {};

  if (apk_role === "unassigned") {
    where.apk_role = null;
  } else if (apk_role) {
    if (!isValidMobileApkRole(apk_role)) {
      const err = new Error("Invalid mobile APK role filter.");
      err.status = 400;
      throw err;
    }
    where.apk_role = apk_role;
  }

  if (is_active !== undefined && is_active !== "" && is_active !== null) {
    where.is_active = is_active === true || is_active === "true";
  }

  where = mergeWhere(
    where,
    buildSearchCondition(search, ["full_name", "email", "phone_number"], Op)
  );

  const { count, rows } = await User.findAndCountAll({
    where,
    include: [
      { model: Structure, as: "structure", required: false },
      {
        model: Department,
        as: "department",
        attributes: ["department_id", "name"],
        required: false,
      },
      {
        model: MobileApkRole,
        as: "mobileApkRole",
        required: false,
      },
      getProfileImageInclude(Attachment),
    ],
    order: [["full_name", "ASC"]],
    limit: l,
    offset,
    distinct: true,
  });

  return {
    data: rows.map((u) => formatUserWithProfileImage(u)),
    meta: buildMeta(count, p, l),
  };
}

async function addUsersToMobileApkRole(code, userIds = []) {
  await getRoleOrThrow(code);
  if (!Array.isArray(userIds) || userIds.length === 0) {
    const err = new Error("At least one user_id is required.");
    err.status = 400;
    throw err;
  }

  const uniqueIds = [...new Set(userIds)];
  const users = await User.findAll({ where: { user_id: uniqueIds } });
  if (users.length !== uniqueIds.length) {
    const err = new Error("One or more users were not found.");
    err.status = 400;
    throw err;
  }

  await User.update({ apk_role: code }, { where: { user_id: uniqueIds } });
  await sendAccountCredentialsForUsers(uniqueIds);

  for (const user of users) {
    try {
      await syncMobileStaffToActiveSchedules(
        user.user_id,
        code,
        user.structure_id
      );
    } catch (syncError) {
      console.error(
        `Web addUsersToMobileApkRole schedule sync error (${user.user_id}):`,
        syncError
      );
    }
  }

  return getMobileApkRoleByCode(code);
}

async function removeUserFromMobileApkRole(code, userId) {
  await getRoleOrThrow(code);
  const user = await User.findByPk(userId);
  if (!user) {
    const err = new Error("User not found.");
    err.status = 404;
    throw err;
  }
  if (user.apk_role !== code) {
    const err = new Error("User is not assigned to this mobile APK role.");
    err.status = 400;
    throw err;
  }
  await user.update({ apk_role: null });
  return getMobileApkRoleByCode(code);
}

async function assignMobileApkRole(userId, apkRole) {
  const user = await User.findByPk(userId);
  if (!user) {
    const err = new Error("User not found.");
    err.status = 404;
    throw err;
  }

  if (apkRole === null || apkRole === undefined || apkRole === "") {
    await user.update({ apk_role: null });
    return getUserWithApkRole(userId);
  }

  if (!isValidMobileApkRole(apkRole)) {
    const err = new Error("apk_role must be admin, event_manager, or agent.");
    err.status = 400;
    throw err;
  }

  await getRoleOrThrow(apkRole);
  await user.update({ apk_role: apkRole });
  await sendAccountCredentialsIfEligible(userId);

  try {
    await syncMobileStaffToActiveSchedules(
      userId,
      apkRole,
      user.structure_id
    );
  } catch (syncError) {
    console.error("Web assignMobileApkRole schedule sync error:", syncError);
  }

  return getUserWithApkRole(userId);
}

async function getUserWithApkRole(userId) {
  const user = await User.findByPk(userId, {
    include: [
      { model: Structure, as: "structure", required: false },
      {
        model: Department,
        as: "department",
        attributes: ["department_id", "name"],
        required: false,
      },
      { model: MobileApkRole, as: "mobileApkRole", required: false },
      getProfileImageInclude(Attachment),
    ],
  });
  if (!user) {
    const err = new Error("User not found.");
    err.status = 404;
    throw err;
  }
  return formatUserWithProfileImage(user);
}

module.exports = {
  listMobileApkRoles,
  getMobileApkRoleByCode,
  updateMobileApkRolePermissions,
  listMobileApkRoleUsers,
  addUsersToMobileApkRole,
  removeUserFromMobileApkRole,
  assignMobileApkRole,
};
