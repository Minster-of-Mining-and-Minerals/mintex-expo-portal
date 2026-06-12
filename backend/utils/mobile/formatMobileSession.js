"use strict";

/**
 * Maps web EventSchedule (+ parent Event) to the mobile Session contract.
 */
function formatMobileSession(schedule, event, options = {}) {
  const { includeMeetingLink = true } = options;

  const plainSchedule = schedule.get ? schedule.get({ plain: true }) : schedule;
  const plainEvent = event?.get ? event.get({ plain: true }) : event;

  const title =
    plainSchedule.title?.trim() ||
    plainEvent?.title?.trim() ||
    undefined;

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

  if (title) payload.title = title;

  const notes = plainEvent?.description?.trim();
  if (notes) payload.notes = notes;

  return payload;
}

module.exports = { formatMobileSession };
