"use strict";

const { buildClosurePayload, syncSessionClosureStatus } = require("../../services/sessionClosureService");

function formatMobileClosureStructure(row) {
  return {
    structureId: row.structure_id,
    name: row.name,
    hasPhotos: Boolean(row.has_photos),
    photoCount: row.photo_count ?? 0,
  };
}

/**
 * Mobile view of web session closure — mirrors GET /events/schedules/:id/closure.
 */
async function getMobileSessionClosure(sessionId) {
  await syncSessionClosureStatus(sessionId);
  const payload = await buildClosurePayload(sessionId, { includeMedia: false });
  if (!payload) return null;

  const schedule = payload.schedule;

  return {
    sessionId: schedule.schedule_id,
    webStatus: schedule.status,
    closureStatus: schedule.closure_status,
    isReadyForClosure: payload.is_ready_for_closure,
    isClosed: schedule.closure_status === "CLOSED",
    requiredStructures: (payload.required_structures || []).map(
      formatMobileClosureStructure
    ),
    validationErrors: payload.validation_errors || [],
    canFinalize: payload.can_finalize,
    recordingUploaded: Boolean(schedule.recording_attachment_id),
  };
}

module.exports = {
  getMobileSessionClosure,
};
