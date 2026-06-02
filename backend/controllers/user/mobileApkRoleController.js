"use strict";

const mobileApkRoleService = require("../../services/mobileApkRoleService");

const listRoles = async (req, res) => {
  try {
    const data = await mobileApkRoleService.listMobileApkRoles();
    return res.status(200).json({
      success: true,
      message: "Mobile APK roles fetched successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch mobile APK roles.",
    });
  }
};

const listUsers = async (req, res) => {
  try {
    const result = await mobileApkRoleService.listMobileApkRoleUsers(req.query);
    return res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch users.",
    });
  }
};

const assignApkRole = async (req, res) => {
  try {
    const data = await mobileApkRoleService.assignMobileApkRole(
      req.params.userId,
      req.body.apk_role
    );
    return res.status(200).json({
      success: true,
      message: "Mobile APK role assigned successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to assign mobile APK role.",
    });
  }
};

const clearApkRole = async (req, res) => {
  try {
    const data = await mobileApkRoleService.assignMobileApkRole(
      req.params.userId,
      null
    );
    return res.status(200).json({
      success: true,
      message: "Mobile APK role removed successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to remove mobile APK role.",
    });
  }
};

module.exports = {
  listRoles,
  listUsers,
  assignApkRole,
  clearApkRole,
};
