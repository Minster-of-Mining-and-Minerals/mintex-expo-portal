const {
  EventSchedule,
  EventParticipant,
  AttendancePermissionCategory,
  User,
  sequelize,
} = require("../models");

function userHasPermission(req, resource, action) {
  const key = `${resource.toLowerCase()}:${action.toLowerCase()}`;
  return req.user?.permissions?.includes(key);
}

async function loadCompletedScheduleForParticipant(participant, transaction) {
  const schedule = await EventSchedule.findByPk(participant.schedule_id, {
    attributes: ["schedule_id", "status"],
    transaction,
  });
  if (!schedule) {
    const err = new Error("Schedule not found");
    err.status = 404;
    throw err;
  }
  if (schedule.status !== "COMPLETED") {
    const err = new Error(
      "Absence permissions are only available after the session is completed"
    );
    err.status = 400;
    throw err;
  }
  return schedule;
}

async function loadAbsentParticipant(participantId, transaction) {
  const participant = await EventParticipant.findByPk(participantId, {
    transaction,
  });
  if (!participant) {
    const err = new Error("Participant not found");
    err.status = 404;
    throw err;
  }
  if (participant.attendance_status !== "ABSENT") {
    const err = new Error("Only absent participants can receive absence permission");
    err.status = 400;
    throw err;
  }
  return participant;
}

async function loadActiveCategory(categoryId, transaction) {
  const category = await AttendancePermissionCategory.findOne({
    where: { category_id: categoryId, is_active: true },
    transaction,
  });
  if (!category) {
    const err = new Error("Attendance permission category not found or inactive");
    err.status = 404;
    throw err;
  }
  return category;
}

const participantReloadInclude = [
  {
    model: AttendancePermissionCategory,
    as: "absencePermissionCategory",
    attributes: ["category_id", "name", "description"],
  },
  {
    model: User,
    as: "absencePermissionGranter",
    attributes: ["user_id", "full_name", "email"],
  },
];

function serializeAbsencePermissionFields(participant) {
  const plain = participant.get ? participant.get({ plain: true }) : participant;
  const permitted = Boolean(plain.absence_permission_category_id);
  return {
    ...plain,
    is_absence_permitted: permitted,
    absence_permission: permitted
      ? {
          category_id: plain.absence_permission_category_id,
          description: plain.absence_permission_description,
          granted_by: plain.absence_permission_granted_by,
          granted_at: plain.absence_permission_granted_at,
          category: plain.absencePermissionCategory || null,
          granter: plain.absencePermissionGranter || null,
        }
      : null,
  };
}

async function grantOrUpdateParticipantAbsencePermission({
  participantId,
  categoryId,
  description,
  grantedByUserId,
}) {
  const trimmedDescription = String(description || "").trim();
  if (!trimmedDescription) {
    const err = new Error("Description is required");
    err.status = 400;
    throw err;
  }

  return sequelize.transaction(async (transaction) => {
    const participant = await loadAbsentParticipant(participantId, transaction);
    await loadCompletedScheduleForParticipant(participant, transaction);
    await loadActiveCategory(categoryId, transaction);

    await participant.update(
      {
        absence_permission_category_id: categoryId,
        absence_permission_description: trimmedDescription,
        absence_permission_granted_by: grantedByUserId,
        absence_permission_granted_at: new Date(),
      },
      { transaction }
    );

    const reloaded = await EventParticipant.findByPk(participantId, {
      attributes: [
        "participant_id",
        "attendance_status",
        "absence_permission_category_id",
        "absence_permission_description",
        "absence_permission_granted_by",
        "absence_permission_granted_at",
      ],
      include: participantReloadInclude,
      transaction,
    });

    return serializeAbsencePermissionFields(reloaded);
  });
}

module.exports = {
  userHasPermission,
  participantReloadInclude,
  serializeAbsencePermissionFields,
  grantOrUpdateParticipantAbsencePermission,
};
