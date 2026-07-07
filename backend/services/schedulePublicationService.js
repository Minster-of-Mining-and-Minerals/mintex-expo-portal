"use strict";

const {
  EventSchedule,
  EventClosureMedia,
} = require("../models");

const PUBLICATION_STATUS = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
};

function buildServiceError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function loadScheduleForPublication(scheduleId, transaction = null) {
  const schedule = await EventSchedule.findByPk(scheduleId, {
    include: [
      {
        model: EventClosureMedia,
        as: "closureMedia",
        required: false,
      },
    ],
    transaction,
  });

  if (!schedule) {
    throw buildServiceError("Schedule not found.", 404);
  }

  return schedule;
}

async function assertCanPublish(schedule) {
  if (schedule.registration_source === "PUBLIC_PAST") {
    const mediaCount = schedule.closureMedia?.length || 0;
    if (mediaCount < 1) {
      throw buildServiceError(
        "At least one attachment is required before publishing this submission."
      );
    }
  }
}

async function publishSchedule(scheduleId, userId, transaction = null) {
  const schedule = await loadScheduleForPublication(scheduleId, transaction);

  if (schedule.publication_status === PUBLICATION_STATUS.PUBLISHED) {
    return schedule;
  }

  await assertCanPublish(schedule);

  const now = new Date();
  await schedule.update(
    {
      publication_status: PUBLICATION_STATUS.PUBLISHED,
      published_at: now,
      published_by: userId || null,
      updated_at: now,
    },
    { transaction }
  );

  return schedule;
}

async function unpublishSchedule(scheduleId, transaction = null) {
  const schedule = await loadScheduleForPublication(scheduleId, transaction);

  if (schedule.publication_status === PUBLICATION_STATUS.DRAFT) {
    return schedule;
  }

  const now = new Date();
  await schedule.update(
    {
      publication_status: PUBLICATION_STATUS.DRAFT,
      updated_at: now,
    },
    { transaction }
  );

  return schedule;
}

module.exports = {
  PUBLICATION_STATUS,
  publishSchedule,
  unpublishSchedule,
  loadScheduleForPublication,
};
