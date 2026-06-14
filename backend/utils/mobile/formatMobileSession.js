"use strict";

/**
 * Maps web EventSchedule (+ parent Event) to the mobile Session contract.
 */
function formatMobileSession(schedule, event, options = {}) {
  const { includeMeetingLink = true } = options;

  const plainSchedule = schedule.get ? schedule.get({ plain: true }) : schedule;
  const plainEvent = event?.get ? event.get({ plain: true }) : event;

  const scheduleTitle =
    plainSchedule.topic?.trim() ||
    plainSchedule.title?.trim() ||
    undefined;
  const eventTitle = plainEvent?.title?.trim() || undefined;
  const title = scheduleTitle || eventTitle || undefined;

  const eventId =
    plainEvent?.event_id ?? plainSchedule.event_id ?? null;

  const sessionLink = includeMeetingLink
    ? plainSchedule.session_link || ""
    : "";

  const payload = {
    id: plainSchedule.schedule_id,
    startsAt: new Date(plainSchedule.start_date).toISOString(),
    endsAt: new Date(plainSchedule.end_date).toISOString(),
    meetingLink: sessionLink,
    createdByUserId: plainEvent?.created_by || "",
    createdAt: new Date(plainSchedule.created_at).toISOString(),
  };

  if (eventId) payload.eventId = eventId;
  if (eventTitle) payload.eventTitle = eventTitle;
  if (scheduleTitle) payload.scheduleTitle = scheduleTitle;
  if (plainSchedule.topic?.trim()) payload.topic = plainSchedule.topic.trim();
  if (plainSchedule.presenter?.trim()) {
    payload.presenter = plainSchedule.presenter.trim();
  }
  if (title) payload.title = title;

  const notes = plainEvent?.description?.trim();
  if (notes) payload.notes = notes;

  if (plainSchedule.status) payload.webStatus = plainSchedule.status;
  if (plainSchedule.closure_status) {
    payload.closureStatus = plainSchedule.closure_status;
  }
  payload.isReadyForClosure =
    plainSchedule.status === "COMPLETED" &&
    plainSchedule.closure_status === "PENDING_CLOSURE";
  payload.isClosed = plainSchedule.closure_status === "CLOSED";

  return payload;
}

module.exports = { formatMobileSession };
