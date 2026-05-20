const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/overview", dashboardController.getOverview);
router.get("/events", dashboardController.getEvents);
router.get("/schedules", dashboardController.getSchedules);
router.get("/attendance", dashboardController.getAttendance);
router.get("/users", dashboardController.getUsers);
router.get("/structures", dashboardController.getStructures);
router.get("/issues", dashboardController.getIssues);

router.get("/stats", dashboardController.getDashboardStats);
router.get("/stats/summary", dashboardController.getDashboardSummary);

module.exports = router;
