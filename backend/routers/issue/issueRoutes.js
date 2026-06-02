const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreateIssue,
  validateEscalate,
  validateAssign,
  validateUnassignNote,
  validateUnassignUser,
  validateResolve,
  validateClose,
  validateReopen,
  validateRelease,
  validateListQuery,
} = require("../../validators/issue/issueValidator");

const {
  createIssue,
  getIssues,
  trackIssueByTicket,
  getIssueById,
  getIssueTimeline,
  markIssue,
  releaseIssue,
  escalateIssue,
  assignIssue,
  getAssignmentOptions,
  unassignIssueUser,
  unassignIssueDepartment,
  resolveIssue,
  closeIssue,
  reopenIssue,
  getDashboardStats,
  previewEscalationPath,
  getSlaBreachedIssues,
} = require("../../controllers/issue/issueController");

/** Public — no authentication required */
router.get("/track/:ticketNumber", trackIssueByTicket);

router.use(authenticateToken);

router.get(
  "/dashboard/stats",
  checkPermission("issues", "read"),
  validateListQuery,
  getDashboardStats
);
router.get(
  "/sla-breached",
  checkPermission("issues", "read"),
  getSlaBreachedIssues
);
router.post(
  "/preview-escalation",
  checkPermission("issues", "read"),
  previewEscalationPath
);

router.get("/", checkPermission("issues", "read"), validateListQuery, getIssues);
router.post("/", checkPermission("issues", "create"), validateCreateIssue, createIssue);
router.get("/:id", checkPermission("issues", "read"), getIssueById);
router.get(
  "/:id/assignment-options",
  checkPermission("issues", "assign"),
  getAssignmentOptions
);
router.get("/:id/timeline", checkPermission("issues", "read"), getIssueTimeline);

router.post("/:id/mark", markIssue);
router.post("/:id/release", validateRelease, releaseIssue);
router.post(
  "/:id/escalate",
  checkPermission("issues", "escalate"),
  validateEscalate,
  escalateIssue
);
router.post(
  "/:id/assign",
  checkPermission("issues", "assign"),
  validateAssign,
  assignIssue
);
router.post(
  "/:id/unassign-user",
  checkPermission("issues", "assign"),
  validateUnassignUser,
  unassignIssueUser
);
router.post(
  "/:id/unassign-department",
  checkPermission("issues", "assign"),
  validateUnassignNote,
  unassignIssueDepartment
);
router.post(
  "/:id/resolve",
  checkPermission("issues", "resolve"),
  validateResolve,
  resolveIssue
);
router.post(
  "/:id/close",
  checkPermission("issues", "close"),
  validateClose,
  closeIssue
);
router.post(
  "/:id/reopen",
  checkPermission("issues", "reopen"),
  validateReopen,
  reopenIssue
);

module.exports = router;
