"use strict";

const issueService = require("../../services/issueEscalationService");
const { simulateEscalationPath } = require("../../utils/issueEscalationEngine");
const { assertCanViewIssue } = require("../../utils/issueListAccess");
const { Issue, IssuePriority } = require("../../models");

const ISSUE_HANDLER_PERMISSIONS = [
  "issues:escalate",
  "issues:assign",
  "issues:resolve",
  "issues:update",
];

function assertCanMarkOrRelease(req, res) {
  const perms = req.user?.permissions || [];
  const allowed = ISSUE_HANDLER_PERMISSIONS.some((key) => perms.includes(key));
  if (!allowed) {
    res.status(403).json({
      success: false,
      message: "Access denied: insufficient permissions to mark or release issues.",
    });
    return false;
  }
  return true;
}

const createIssue = async (req, res) => {
  try {
    const data = await issueService.createIssue(req.user, req.body);
    return res.status(201).json({
      success: true,
      message: "Issue created successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to create issue.",
    });
  }
};

const getIssues = async (req, res) => {
  try {
    const result = await issueService.listIssues(req.query, req.user);
    return res.status(200).json({
      success: true,
      message: "Issues fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch issues.",
    });
  }
};

const trackIssueByTicket = async (req, res) => {
  try {
    const data = await issueService.getIssueByTicketNumber(req.params.ticketNumber);
    return res.status(200).json({
      success: true,
      message: "Complaint fetched successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch complaint.",
    });
  }
};

const getIssueById = async (req, res) => {
  try {
    await assertCanViewIssue(req.params.id, req.user);
    const data = await issueService.getIssueById(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Issue not found." });
    }
    return res.status(200).json({
      success: true,
      message: "Issue fetched successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch issue.",
    });
  }
};

const getIssueTimeline = async (req, res) => {
  try {
    await assertCanViewIssue(req.params.id, req.user);
    const issue = await issueService.getIssueById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue not found." });
    }
    return res.status(200).json({
      success: true,
      data: {
        activity_logs: issue.activityLogs || [],
        escalations: issue.escalations || [],
        resolutions: issue.resolutions || [],
      },
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch timeline.",
    });
  }
};

const escalateIssue = async (req, res) => {
  try {
    const data = await issueService.escalateIssueUp(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Issue escalated successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to escalate issue.",
    });
  }
};

const markIssue = async (req, res) => {
  if (!assertCanMarkOrRelease(req, res)) return;
  try {
    const data = await issueService.markIssue(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      message: "Issue marked successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to mark issue.",
    });
  }
};

const releaseIssue = async (req, res) => {
  if (!assertCanMarkOrRelease(req, res)) return;
  try {
    const data = await issueService.releaseIssue(req.params.id, req.user, req.body);
    return res.status(200).json({
      success: true,
      message: "Issue released successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to release issue.",
    });
  }
};

const assignIssue = async (req, res) => {
  try {
    const { assignment_type = "department", to_department_id, to_user_id, note } =
      req.body;
    const data =
      assignment_type === "user"
        ? await issueService.assignIssueToUser(req.params.id, req.user, {
            to_user_id,
            note,
          })
        : await issueService.assignIssueDown(req.params.id, req.user, {
            to_department_id,
            note,
          });
    return res.status(200).json({
      success: true,
      message:
        assignment_type === "user"
          ? "Issue assigned to user successfully."
          : "Issue assigned to department successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to assign issue.",
    });
  }
};

const getAssignmentOptions = async (req, res) => {
  try {
    const data = await issueService.getAssignmentOptions(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to load assignment options.",
    });
  }
};

const unassignIssueUser = async (req, res) => {
  try {
    const data = await issueService.unassignIssueUser(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "User assignment removed.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to remove user assignment.",
    });
  }
};

const unassignIssueDepartment = async (req, res) => {
  try {
    const data = await issueService.unassignIssueDepartment(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Department assignment updated.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to remove department assignment.",
    });
  }
};

const resolveIssue = async (req, res) => {
  try {
    const data = await issueService.resolveIssue(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Issue resolved successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to resolve issue.",
    });
  }
};

const closeIssue = async (req, res) => {
  try {
    const data = await issueService.closeIssue(req.params.id, req.user, req.body);
    return res.status(200).json({
      success: true,
      message: "Issue closed successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to close issue.",
    });
  }
};

const reopenIssue = async (req, res) => {
  try {
    const data = await issueService.reopenIssue(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Issue reopened successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to reopen issue.",
    });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const { mergeIssueListQuery } = require("../../utils/issueListAccess");
    const mergedQuery = await mergeIssueListQuery(req.query, req.user);

    if (mergedQuery.__denyAll) {
      return res.status(200).json({
        success: true,
        data: issueService.emptyIssueDashboardStats(),
      });
    }

    const where = await issueService.buildIssueListWhereFromQuery(mergedQuery);
    const data = await issueService.getDashboardStats({ where });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch dashboard stats.",
    });
  }
};

const previewEscalationPath = async (req, res) => {
  try {
    const { structure_id, department_id, priority_id } = req.body;
    let snapshot = null;
    if (priority_id) {
      const priority = await IssuePriority.findByPk(priority_id);
      if (priority) {
        const { buildPrioritySnapshot } = require("../../utils/issueEscalationEngine");
        snapshot = buildPrioritySnapshot(priority);
      }
    }
    const simulatedIssue = {
      current_assigned_structure_id: structure_id,
      current_assigned_department_id: department_id,
    };
    const path = await simulateEscalationPath(simulatedIssue, snapshot);
    return res.status(200).json({ success: true, data: path });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to preview escalation path.",
    });
  }
};

const getSlaBreachedIssues = async (req, res) => {
  try {
    const { Op } = require("sequelize");
    const rows = await Issue.findAll({
      where: {
        is_group_complaint: false,
        sla_due_at: { [Op.lte]: new Date() },
        status: { [Op.notIn]: ["CLOSED", "RESOLVED"] },
        ...(req.query.structure_id
          ? { structure_id: req.query.structure_id }
          : {}),
      },
      include: [{ model: IssuePriority, as: "priority" }],
      order: [["sla_due_at", "ASC"]],
      limit: Math.min(Number(req.query.limit) || 50, 200),
    });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch SLA breached issues.",
    });
  }
};

module.exports = {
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
};
