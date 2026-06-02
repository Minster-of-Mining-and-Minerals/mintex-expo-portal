"use strict";

const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreateGroupComplaint,
  validateUpdateStatus,
  validateResolve,
  validateListQuery,
  validateHandlersQuery,
} = require("../../validators/issue/groupComplaintValidator");

const {
  listHandlers,
  listGroupComplaints,
  getGroupComplaintById,
  createGroupComplaint,
  updateGroupComplaintStatus,
  resolveGroupComplaint,
} = require("../../controllers/issue/groupComplaintController");

router.use(authenticateToken);

const requireGroupComplaintAccess = checkPermission("group_complaint", "access");

/** Create allowed with group_complaint:create or group_complaint:access. */
const requireGroupComplaintCreate = (req, res, next) => {
  const perms = req.user?.permissions || [];
  if (
    perms.includes("group_complaint:create") ||
    perms.includes("group_complaint:access")
  ) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message:
      "Access denied: Required permission group_complaint:create or group_complaint:access",
  });
};

router.get("/handlers", requireGroupComplaintAccess, validateHandlersQuery, listHandlers);
router.get("/", requireGroupComplaintAccess, validateListQuery, listGroupComplaints);
router.post("/", requireGroupComplaintCreate, validateCreateGroupComplaint, createGroupComplaint);
router.get("/:id", requireGroupComplaintAccess, getGroupComplaintById);
router.patch("/:id/status", requireGroupComplaintAccess, validateUpdateStatus, updateGroupComplaintStatus);
router.post("/:id/resolve", requireGroupComplaintAccess, validateResolve, resolveGroupComplaint);

module.exports = router;
