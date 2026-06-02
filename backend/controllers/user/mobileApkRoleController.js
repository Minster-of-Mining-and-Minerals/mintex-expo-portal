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

const getRoleByCode = async (req, res) => {
  try {
    const data = await mobileApkRoleService.getMobileApkRoleByCode(req.params.code);
    return res.status(200).json({
      success: true,
      message: "Mobile APK role fetched successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch mobile APK role.",
    });
  }
};

const updateRolePermissions = async (req, res) => {
  try {
    const data = await mobileApkRoleService.updateMobileApkRolePermissions(
      req.params.code,
      req.body.permission_ids
    );
    return res.status(200).json({
      success: true,
      message: "Mobile APK role permissions updated successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update mobile APK role permissions.",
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

const addUsersToRole = async (req, res) => {
  try {
    const data = await mobileApkRoleService.addUsersToMobileApkRole(
      req.params.code,
      req.body.user_ids
    );
    return res.status(200).json({
      success: true,
      message: "Users assigned to mobile APK role successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to assign users.",
    });
  }
};

const removeUserFromRole = async (req, res) => {
  try {
    const data = await mobileApkRoleService.removeUserFromMobileApkRole(
      req.params.code,
      req.params.userId
    );
    return res.status(200).json({
      success: true,
      message: "User removed from mobile APK role successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to remove user from role.",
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
  getRoleByCode,
  updateRolePermissions,
  listUsers,
  addUsersToRole,
  removeUserFromRole,
  assignApkRole,
  clearApkRole,
};
