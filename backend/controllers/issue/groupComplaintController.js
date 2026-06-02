"use strict";

const groupComplaintService = require("../../services/groupComplaintService");
const { userHasGroupComplaintAccess } = require("../../utils/groupComplaintAccess");

function assertGroupComplaintAccess(req, res) {
  if (!userHasGroupComplaintAccess(req.user)) {
    res.status(403).json({
      success: false,
      message: "Access denied: group_complaint permission required.",
    });
    return false;
  }
  return true;
}

const listHandlers = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const result = await groupComplaintService.listGroupComplaintHandlers(req.query);
    return res.status(200).json({
      success: true,
      message: "Group complaint handlers fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch group complaint handlers.",
    });
  }
};

const listGroupComplaints = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const result = await groupComplaintService.listGroupComplaints(req.query);
    return res.status(200).json({
      success: true,
      message: "Group complaints fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch group complaints.",
    });
  }
};

const getGroupComplaintById = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const data = await groupComplaintService.getGroupComplaintById(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Group complaint fetched successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch group complaint.",
    });
  }
};

const createGroupComplaint = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const data = await groupComplaintService.createGroupComplaint(req.user, req.body);
    return res.status(201).json({
      success: true,
      message: "Group complaint created successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to create group complaint.",
    });
  }
};

const updateGroupComplaintStatus = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const data = await groupComplaintService.updateGroupComplaintStatus(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Group complaint status updated successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update group complaint status.",
    });
  }
};

const resolveGroupComplaint = async (req, res) => {
  if (!assertGroupComplaintAccess(req, res)) return;
  try {
    const data = await groupComplaintService.resolveGroupComplaint(
      req.params.id,
      req.user,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Group complaint resolved successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to resolve group complaint.",
    });
  }
};

module.exports = {
  listHandlers,
  listGroupComplaints,
  getGroupComplaintById,
  createGroupComplaint,
  updateGroupComplaintStatus,
  resolveGroupComplaint,
};
