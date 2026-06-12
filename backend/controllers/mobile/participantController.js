const { validate: isUuid } = require("uuid");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { canViewBranch } = require("../../utils/mobile/mobileAttendanceService");
const { listBranchParticipants } = require("../../utils/mobile/mobileParticipantService");

const listForBranch = async (req, res) => {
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
        "You can only view participants for your own branch."
      );
    }

    const { sessionId } = req.query;
    if (sessionId && !isUuid(sessionId)) {
      return sendMobileError(res, 400, "validation_error", "Invalid session id.");
    }

    const participants = await listBranchParticipants(branchId, { sessionId });
    return res.status(200).json(participants);
  } catch (error) {
    console.error("Mobile listBranchParticipants error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  listForBranch,
};
