"use strict";

const { Op } = require("sequelize");
const { User, MobileApkRole, Structure, Department, Attachment } = require("../models");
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

  const role = await MobileApkRole.findByPk(apkRole);
  if (!role) {
    const err = new Error("Mobile APK role not found.");
    err.status = 400;
    throw err;
  }

  await user.update({ apk_role: apkRole });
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
  listMobileApkRoleUsers,
  assignMobileApkRole,
};
