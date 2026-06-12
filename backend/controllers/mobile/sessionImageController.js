"use strict";

const { validate: isUuid } = require("uuid");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const {
  listSessionImagesForBranch,
  uploadSessionImageForBranch,
  deleteSessionImage,
} = require("../../utils/mobile/mobileSessionImageService");
const { canViewBranch } = require("../../utils/mobile/mobileAttendanceService");
const { isApkAdmin } = require("../../utils/mobile/mobileRoles");

function handleServiceError(res, error) {
  if (error.status && error.code) {
    return sendMobileError(res, error.status, error.code, error.message);
  }
  console.error("Mobile session image error:", error);
  return sendMobileError(res, 500, "internal_error", "Internal server error.");
}

const listForBranchSession = async (req, res) => {
  try {
    const { sessionId, branchId } = req.params;
    if (!isUuid(sessionId) || !isUuid(branchId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid id.");
    }

    const { getUserPermissionKeys, userHasPermissionKey } = require("../../utils/mobile/mobilePermissions");
    const permissions = req.user.permissions
      ? req.user.permissions
      : Array.from(await getUserPermissionKeys(req.user.user_id));

    const canViewImages =
      isApkAdmin(req.user.apk_role) ||
      userHasPermissionKey(permissions, "session_closure", "view_submissions") ||
      userHasPermissionKey(permissions, "session_closure", "upload_photos");

    if (!canViewImages) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "session_closure:view_submissions required to view photos."
      );
    }

    if (!canViewBranch(req.user, branchId) && !isApkAdmin(req.user.apk_role)) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "You can only view images for your own branch."
      );
    }

    const images = await listSessionImagesForBranch(sessionId, branchId);
    return res.status(200).json(images);
  } catch (error) {
    return handleServiceError(res, error);
  }
};

const uploadForBranchSession = async (req, res) => {
  try {
    const { sessionId, branchId } = req.params;
    if (!isUuid(sessionId) || !isUuid(branchId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid id.");
    }

    if (!req.file) {
      return sendMobileError(res, 400, "validation_error", "Image file is required.");
    }

    if (
      req.user.structure_id !== branchId &&
      !isApkAdmin(req.user.apk_role)
    ) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "You can only upload images for your own branch."
      );
    }

    const image = await uploadSessionImageForBranch({
      sessionId,
      branchId,
      userId: req.user.user_id,
      file: req.file,
    });

    return res.status(201).json(image);
  } catch (error) {
    return handleServiceError(res, error);
  }
};

const deleteImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    if (!isUuid(imageId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid image id.");
    }

    await deleteSessionImage(imageId, req.user);
    return res.status(204).send();
  } catch (error) {
    return handleServiceError(res, error);
  }
};

module.exports = {
  listForBranchSession,
  uploadForBranchSession,
  deleteImage,
};
