const dashboardService = require("../services/dashboardService");

function userHasDashboardAccess(req) {
  return req.user?.permissions?.includes("dashboard:view");
}

function denyUnlessDashboard(req, res) {
  if (!userHasDashboardAccess(req)) {
    res.status(403).json({
      success: false,
      message: "Access denied: dashboard:view required",
    });
    return false;
  }
  return true;
}

async function handle(req, res, handler) {
  try {
    if (!denyUnlessDashboard(req, res)) return;
    const filters = await dashboardService.parseFilters(req.query);
    const data = await handler(filters);
    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully",
      data,
      filters: {
        structure_id: filters.structureIds?.[0] || req.query.structure_id || null,
        include_children: req.query.include_children !== "false",
        event_id: filters.eventId,
        schedule_id: filters.scheduleId,
        date_from: req.query.date_from || null,
        date_to: req.query.date_to || null,
        attendance_status: filters.attendanceStatus,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch dashboard data",
    });
  }
}

const getOverview = (req, res) =>
  handle(req, res, (f) => dashboardService.getOverview(f));

const getEvents = (req, res) =>
  handle(req, res, (f) => dashboardService.getEventAnalytics(f));

const getSchedules = (req, res) =>
  handle(req, res, (f) => dashboardService.getScheduleAnalytics(f));

const getAttendance = (req, res) =>
  handle(req, res, (f) => dashboardService.getAttendanceAnalytics(f));

const getUsers = (req, res) =>
  handle(req, res, (f) => dashboardService.getUserAnalytics(f));

const getStructures = (req, res) =>
  handle(req, res, (f) => dashboardService.getStructureAnalytics(f));

const getDashboardStats = async (req, res) => {
  try {
    if (!denyUnlessDashboard(req, res)) return;
    const result = await dashboardService.getDashboardStats(
      req.query.sectorNodeId || req.query.structure_id
    );
    return res.status(result.success ? 200 : 500).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getIssues = (req, res) =>
  handle(req, res, (f) => dashboardService.getIssueAnalytics(f));

const getDashboardSummary = async (req, res) => {
  try {
    if (!denyUnlessDashboard(req, res)) return;
    const result = await dashboardService.getDashboardSummary();
    return res.status(result.success ? 200 : 500).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getOverview,
  getEvents,
  getSchedules,
  getAttendance,
  getUsers,
  getStructures,
  getIssues,
  getDashboardStats,
  getDashboardSummary,
};
