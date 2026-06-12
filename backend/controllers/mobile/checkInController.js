"use strict";

const { validate: isUuid } = require("uuid");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const {
  checkInByCode,
  checkInByQr,
  CheckInError,
} = require("../../services/checkInService");
const {
  mapWebAttendanceStatus,
  canViewBranch,
} = require("../../utils/mobile/mobileAttendanceService");
const {
  listMyCheckInLogs,
  listBranchCheckInLogs,
  listBranchCheckInStaff,
} = require("../../utils/mobile/mobileCheckInLogService");

function mapScannerContext(user) {
  return {
    user_id: user.user_id,
    apk_role: user.apk_role ?? null,
    structure_id: user.structure_id ?? null,
  };
}

function formatMobileCheckInResult(result, scannedBy) {
  const participant = result.participant;
  const user = participant.user;

  return {
    participantId: participant.participant_id,
    userId: user.user_id,
    name: user.full_name,
    status: mapWebAttendanceStatus(result.attendanceStatus),
    markedAt: result.checkedInAt.toISOString(),
    markedByUserId: scannedBy,
    webAttendanceStatus: result.attendanceStatus,
    scheduleId: result.schedule.schedule_id,
  };
}

function handleCheckInError(res, error) {
  if (error instanceof CheckInError) {
    return sendMobileError(res, error.status, error.code, error.message);
  }
  console.error("Mobile check-in error:", error);
  return sendMobileError(res, 500, "internal_error", "Internal server error.");
}

const checkInByCodeHandler = async (req, res) => {
  try {
    const { code, sessionId, deviceInfo } = req.body;

    if (sessionId && !isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const result = await checkInByCode({
      attendance_code: code,
      schedule_id: sessionId ?? null,
      scanned_by: req.user.user_id,
      scanner: mapScannerContext(req.user),
      device_info: deviceInfo,
      ip_address: req.ip,
    });

    return res.status(200).json(
      formatMobileCheckInResult(result, req.user.user_id)
    );
  } catch (error) {
    return handleCheckInError(res, error);
  }
};

const checkInByQrHandler = async (req, res) => {
  try {
    const { qrToken, deviceInfo } = req.body;

    const result = await checkInByQr({
      qr_token: qrToken,
      scanned_by: req.user.user_id,
      scanner: mapScannerContext(req.user),
      device_info: deviceInfo,
      ip_address: req.ip,
    });

    return res.status(200).json(
      formatMobileCheckInResult(result, req.user.user_id)
    );
  } catch (error) {
    return handleCheckInError(res, error);
  }
};

const listMyLogs = async (req, res) => {
  try {
    const { sessionId } = req.query;
    if (sessionId && !isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const logs = await listMyCheckInLogs(req.user.user_id, { sessionId });
    return res.status(200).json(logs);
  } catch (error) {
    console.error("Mobile listMyCheckInLogs error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const listBranchCheckInStaffHandler = async (req, res) => {
  try {
    const { branchId } = req.params;
    if (!isUuid(branchId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }

    if (!canViewBranch(req.user, branchId)) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "You can only view check-in staff for your own branch."
      );
    }

    const staff = await listBranchCheckInStaff(branchId);
    return res.status(200).json(staff);
  } catch (error) {
    console.error("Mobile listBranchCheckInStaff error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const listBranchCheckInLogsHandler = async (req, res) => {
  try {
    const { branchId } = req.params;
    const { sessionId } = req.query;

    if (!isUuid(branchId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }
    if (sessionId && !isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    if (!canViewBranch(req.user, branchId)) {
      return sendMobileError(
        res,
        403,
        "forbidden",
        "You can only view check-in logs for your own branch."
      );
    }

    const logs = await listBranchCheckInLogs(branchId, { sessionId });
    return res.status(200).json(logs);
  } catch (error) {
    console.error("Mobile listBranchCheckInLogs error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  checkInByCodeHandler,
  checkInByQrHandler,
  listMyLogs,
  listBranchCheckInLogsHandler,
  listBranchCheckInStaffHandler,
};
