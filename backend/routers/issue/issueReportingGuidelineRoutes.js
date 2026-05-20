const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  checkPermission,
} = require("../../middlewares/authMiddleware");

const {
  validateCreateGuideline,
  validateUpdateGuideline,
  validateReorder,
} = require("../../validators/issue/issueReportingGuidelineValidator");

const {
  listGuidelines,
  getActiveGuidelines,
  getGuidelineById,
  createGuideline,
  updateGuideline,
  deleteGuideline,
  reorderGuidelines,
} = require("../../controllers/issue/issueReportingGuidelineController");

router.use(authenticateToken);

router.get("/active", getActiveGuidelines);

router.get(
  "/",
  checkPermission("issue_reporting_guidelines", "read"),
  listGuidelines
);
router.post(
  "/",
  checkPermission("issue_reporting_guidelines", "create"),
  validateCreateGuideline,
  createGuideline
);
router.post(
  "/reorder",
  checkPermission("issue_reporting_guidelines", "update"),
  validateReorder,
  reorderGuidelines
);
router.get(
  "/:id",
  checkPermission("issue_reporting_guidelines", "read"),
  getGuidelineById
);
router.put(
  "/:id",
  checkPermission("issue_reporting_guidelines", "update"),
  validateUpdateGuideline,
  updateGuideline
);
router.delete(
  "/:id",
  checkPermission("issue_reporting_guidelines", "delete"),
  deleteGuideline
);

module.exports = router;
