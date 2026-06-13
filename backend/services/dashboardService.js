const {
  Event,
  EventSchedule,
  EventParticipant,
  User,
  Structure,
  sequelize,
} = require("../models");
const { Op, fn, col, literal } = require("sequelize");
const { getDescendantStructureIds } = require("../utils/structureTree");
const { parseFilterDateStart, parseFilterDateEnd } = require("../utils/datetime");

const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE"];
const SCHEDULE_STATUSES = ["UPCOMING", "ONGOING", "COMPLETED", "CANCELLED"];

async function parseFilters(query = {}) {
  const {
    structure_id,
    include_children = "true",
    event_id,
    schedule_id,
    date_from,
    date_to,
    attendance_status,
    issue_status,
    issue_category_id,
    issue_priority_id,
  } = query;

  let structureIds = null;
  if (structure_id) {
    structureIds =
      include_children === "false"
        ? [structure_id]
        : await getDescendantStructureIds(structure_id);
  }

  let dateFrom = null;
  let dateTo = null;

  if (date_from) {
    dateFrom = parseFilterDateStart(date_from);
  }

  if (date_to) {
    dateTo = parseFilterDateEnd(date_to);
  }

  return {
    structureIds,
    eventId: event_id || null,
    scheduleId: schedule_id || null,
    dateFrom,
    dateTo,
    attendanceStatus: attendance_status || null,
    issueStatus: issue_status || null,
    issueCategoryId: issue_category_id || null,
    issuePriorityId: issue_priority_id || null,
  };
}

function buildEventWhere(filters) {
  const where = {};
  if (filters.structureIds?.length) {
    where.structure_id = { [Op.in]: filters.structureIds };
  }
  if (filters.eventId) where.event_id = filters.eventId;
  if (filters.dateFrom || filters.dateTo) {
    where.created_at = {};
    if (filters.dateFrom) where.created_at[Op.gte] = filters.dateFrom;
    if (filters.dateTo) where.created_at[Op.lte] = filters.dateTo;
  }
  return where;
}

function buildScheduleWhere(filters) {
  const where = {};
  if (filters.scheduleId) where.schedule_id = filters.scheduleId;
  if (filters.dateFrom || filters.dateTo) {
    where[Op.and] = where[Op.and] || [];
    if (filters.dateFrom) {
      where[Op.and].push({ end_date: { [Op.gte]: filters.dateFrom } });
    }
    if (filters.dateTo) {
      where[Op.and].push({ start_date: { [Op.lte]: filters.dateTo } });
    }
  }
  return where;
}

function scheduleEventInclude(filters, required = true) {
  const eventWhere = buildEventWhere(filters);
  const hasEventFilter =
    filters.eventId ||
    (filters.structureIds && filters.structureIds.length > 0);

  if (!hasEventFilter) return null;

  return {
    model: Event,
    as: "event",
    attributes: [],
    required,
    where: eventWhere,
  };
}

async function resolveScopedScheduleIds(filters) {
  const scheduleWhere = buildScheduleWhere(filters);
  const eventInclude = scheduleEventInclude(filters);

  const query = {
    attributes: ["schedule_id"],
    where: scheduleWhere,
    raw: true,
  };
  if (eventInclude) query.include = [eventInclude];

  const rows = await EventSchedule.findAll(query);
  return rows.map((r) => r.schedule_id);
}

async function buildParticipantWhere(filters) {
  const where = {};
  if (filters.attendanceStatus) {
    where.attendance_status = filters.attendanceStatus;
  }

  const needsScope =
    filters.scheduleId ||
    filters.eventId ||
    (filters.structureIds && filters.structureIds.length) ||
    filters.dateFrom ||
    filters.dateTo;

  if (needsScope) {
    const scheduleIds = await resolveScopedScheduleIds(filters);
    where.schedule_id =
      scheduleIds.length > 0
        ? { [Op.in]: scheduleIds }
        : { [Op.in]: ["00000000-0000-4000-8000-000000000000"] };
  }

  return where;
}

function buildUserWhere(filters) {
  const where = { is_active: true };
  if (filters.structureIds?.length) {
    where.structure_id = { [Op.in]: filters.structureIds };
  }
  return where;
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

async function countParticipantsByStatus(filters) {
  const baseWhere = await buildParticipantWhere(filters);
  const results = await EventParticipant.findAll({
    attributes: [
      "attendance_status",
      [fn("COUNT", col("participant_id")), "count"],
    ],
    where: baseWhere,
    group: ["attendance_status"],
    raw: true,
  });

  const counts = { PRESENT: 0, ABSENT: 0, LATE: 0 };
  for (const row of results) {
    counts[row.attendance_status] = parseInt(row.count, 10) || 0;
  }

  const permittedAbsence = await EventParticipant.count({
    where: {
      ...baseWhere,
      attendance_status: "ABSENT",
      absence_permission_category_id: { [Op.ne]: null },
    },
  });

  return { ...counts, permitted_absence: permittedAbsence };
}

async function getOverview(filters) {
  const eventWhere = buildEventWhere(filters);
  const scheduleWhere = buildScheduleWhere(filters);
  const scheduleInclude = scheduleEventInclude(filters);
  const userWhere = buildUserWhere(filters);
  const structureWhere = filters.structureIds?.length
    ? { structure_id: { [Op.in]: filters.structureIds }, is_active: true }
    : { is_active: true };

  const scheduleQuery = { where: scheduleWhere };
  if (scheduleInclude) scheduleQuery.include = [scheduleInclude];

  const [
    totalEvents,
    activeEvents,
    totalUsers,
    totalStructures,
    attendanceCounts,
    scheduleStatusRows,
  ] = await Promise.all([
    Event.count({ where: eventWhere }),
    Event.count({ where: { ...eventWhere, is_active: true } }),
    User.count({ where: userWhere }),
    Structure.count({ where: structureWhere }),
    countParticipantsByStatus(filters),
    EventSchedule.findAll({
      attributes: [
        "status",
        [fn("COUNT", col("schedule_id")), "count"],
      ],
      ...scheduleQuery,
      group: ["status"],
      raw: true,
    }),
  ]);

  const scheduleByStatus = { UPCOMING: 0, ONGOING: 0, COMPLETED: 0, CANCELLED: 0 };
  let totalSchedules = 0;
  for (const row of scheduleStatusRows) {
    const c = parseInt(row.count, 10) || 0;
    scheduleByStatus[row.status] = c;
    totalSchedules += c;
  }

  const totalAttendanceRecords =
    attendanceCounts.PRESENT +
    attendanceCounts.ABSENT +
    attendanceCounts.LATE;

  return {
    total_events: totalEvents,
    active_events: activeEvents,
    total_schedules: totalSchedules,
    total_users: totalUsers,
    total_structures: totalStructures,
    total_present: attendanceCounts.PRESENT,
    total_absent: attendanceCounts.ABSENT,
    total_late: attendanceCounts.LATE,
    total_permitted_absence: attendanceCounts.permitted_absence,
    schedules_completed: scheduleByStatus.COMPLETED,
    schedules_ongoing: scheduleByStatus.ONGOING,
    schedules_upcoming: scheduleByStatus.UPCOMING,
    schedules_cancelled: scheduleByStatus.CANCELLED,
    attendance_total: totalAttendanceRecords,
  };
}

async function getEventAnalytics(filters) {
  const eventWhere = buildEventWhere(filters);

  const [total, active, inactive, perStructure, overTime] = await Promise.all([
    Event.count({ where: eventWhere }),
    Event.count({ where: { ...eventWhere, is_active: true } }),
    Event.count({ where: { ...eventWhere, is_active: false } }),
    Event.findAll({
      attributes: [
        "structure_id",
        [fn("COUNT", col("event_id")), "event_count"],
      ],
      where: eventWhere,
      include: [
        {
          model: Structure,
          as: "structure",
          attributes: ["structure_id", "name"],
        },
      ],
      group: ["Event.structure_id", "structure.structure_id", "structure.name"],
      raw: true,
      nest: true,
    }),
    Event.findAll({
      attributes: [
        [fn("DATE_TRUNC", "month", col("created_at")), "period"],
        [fn("COUNT", col("event_id")), "count"],
      ],
      where: eventWhere,
      group: [literal("DATE_TRUNC('month', created_at)")],
      order: [[literal("DATE_TRUNC('month', created_at)"), "ASC"]],
      raw: true,
    }),
  ]);

  const eventsPerStructure = perStructure.map((row) => ({
    structure_id: row.structure_id,
    name: row.structure?.name || "Unknown",
    count: parseInt(row.event_count, 10) || 0,
  }));

  const eventsOverTime = overTime.map((row) => ({
    period: row.period,
    count: parseInt(row.count, 10) || 0,
  }));

  return {
    total_events: total,
    active_events: active,
    inactive_events: inactive,
    events_per_structure: eventsPerStructure,
    events_over_time: eventsOverTime,
  };
}

async function getScheduleAnalytics(filters) {
  const scheduleWhere = buildScheduleWhere(filters);
  const scheduleInclude = scheduleEventInclude(filters);
  const scheduleQuery = { where: scheduleWhere };
  if (scheduleInclude) scheduleQuery.include = [scheduleInclude];

  const statusRows = await EventSchedule.findAll({
    attributes: [
      "status",
      [fn("COUNT", col("schedule_id")), "count"],
    ],
    ...scheduleQuery,
    group: ["status"],
    raw: true,
  });

  const byStatus = { UPCOMING: 0, ONGOING: 0, COMPLETED: 0, CANCELLED: 0 };
  let total = 0;
  for (const row of statusRows) {
    const c = parseInt(row.count, 10) || 0;
    byStatus[row.status] = c;
    total += c;
  }

  const scheduleAttendance = await EventSchedule.findAll({
    attributes: [
      "schedule_id",
      "title",
      "status",
      "start_date",
      "end_date",
      [literal(`(
        SELECT COUNT(*)::int FROM event_participants ep
        WHERE ep.schedule_id = "EventSchedule"."schedule_id"
        AND ep.attendance_status = 'PRESENT'
      )`), "present"],
      [literal(`(
        SELECT COUNT(*)::int FROM event_participants ep
        WHERE ep.schedule_id = "EventSchedule"."schedule_id"
      )`), "total_participants"],
    ],
    ...scheduleQuery,
    order: [["start_date", "DESC"]],
    limit: 20,
    raw: true,
  });

  const attendanceBySchedule = scheduleAttendance.map((s) => {
    const present = parseInt(s.present, 10) || 0;
    const totalP = parseInt(s.total_participants, 10) || 0;
    return {
      schedule_id: s.schedule_id,
      title: s.title,
      status: s.status,
      start_date: s.start_date,
      end_date: s.end_date,
      present,
      total_participants: totalP,
      attendance_rate: pct(present, totalP),
    };
  });

  return {
    total_schedules: total,
    by_status: byStatus,
    attendance_by_schedule: attendanceBySchedule,
    chart_schedule_status: SCHEDULE_STATUSES.filter((s) => s !== "CANCELLED").map(
      (status) => ({
        status,
        label: status.charAt(0) + status.slice(1).toLowerCase(),
        count: byStatus[status] || 0,
      })
    ),
  };
}

async function getAttendanceAnalytics(filters) {
  const counts = await countParticipantsByStatus(filters);
  const total =
    counts.PRESENT + counts.ABSENT + counts.LATE || 0;

  const participantWhere = await buildParticipantWhere(filters);

  const trend = await EventParticipant.findAll({
    attributes: [
      [
        fn("DATE_TRUNC", "month", col("schedule.end_date")),
        "period",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'PRESENT' THEN 1 ELSE 0 END`)
        ),
        "present",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'ABSENT' THEN 1 ELSE 0 END`)
        ),
        "absent",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'LATE' THEN 1 ELSE 0 END`)
        ),
        "late",
      ],
    ],
    where: participantWhere,
    include: [
      {
        model: EventSchedule,
        as: "schedule",
        attributes: [],
        required: true,
      },
    ],
    group: [literal(`DATE_TRUNC('month', "schedule"."end_date")`)],
    order: [[literal(`DATE_TRUNC('month', "schedule"."end_date")`), "ASC"]],
    raw: true,
  });

  const byEvent = await EventParticipant.findAll({
    attributes: [
      [col("schedule.event.event_id"), "event_id"],
      [col("schedule.event.title"), "title"],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'PRESENT' THEN 1 ELSE 0 END`)
        ),
        "present",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'ABSENT' THEN 1 ELSE 0 END`)
        ),
        "absent",
      ],
      [
        fn(
          "SUM",
          literal(`CASE WHEN attendance_status = 'LATE' THEN 1 ELSE 0 END`)
        ),
        "late",
      ],
    ],
    where: participantWhere,
    include: [
      {
        model: EventSchedule,
        as: "schedule",
        attributes: [],
        required: true,
        include: [
          {
            model: Event,
            as: "event",
            attributes: [],
            required: true,
          },
        ],
      },
    ],
    group: [
      col("schedule.event.event_id"),
      col("schedule.event.title"),
    ],
    order: [[literal("present"), "DESC"]],
    limit: 10,
    raw: true,
  });

  return {
    counts: {
      present: counts.PRESENT,
      absent: counts.ABSENT,
      late: counts.LATE,
      permitted_absence: counts.permitted_absence,
    },
    percentages: {
      present: pct(counts.PRESENT, total),
      absent: pct(counts.ABSENT, total),
      late: pct(counts.LATE, total),
      permitted_absence: pct(counts.permitted_absence, counts.ABSENT),
    },
    chart_attendance_pie: [
      { name: "Present", value: counts.PRESENT, key: "present" },
      { name: "Absent", value: counts.ABSENT, key: "absent" },
      { name: "Late", value: counts.LATE, key: "late" },
      {
        name: "Permitted absence",
        value: counts.permitted_absence,
        key: "permitted",
      },
    ].filter((d) => d.value > 0),
    attendance_trend: trend.map((row) => ({
      period: row.period,
      present: parseInt(row.present, 10) || 0,
      absent: parseInt(row.absent, 10) || 0,
      late: parseInt(row.late, 10) || 0,
    })),
    by_event: byEvent.map((row) => ({
      event_id: row.event_id,
      title: row.title,
      present: parseInt(row.present, 10) || 0,
      absent: parseInt(row.absent, 10) || 0,
      late: parseInt(row.late, 10) || 0,
    })),
  };
}

async function topUsersByStatus(filters, status, limit = 5) {
  const participantWhere = await buildParticipantWhere({
    ...filters,
    attendanceStatus: status,
  });

  const rows = await EventParticipant.findAll({
    attributes: [
      "user_id",
      [fn("COUNT", col("participant_id")), "count"],
    ],
    where: participantWhere,
    include: [
      {
        model: User,
        as: "user",
        attributes: ["user_id", "full_name", "email", "structure_id"],
      },
    ],
    group: ["EventParticipant.user_id", "user.user_id"],
    order: [[literal("count"), "DESC"]],
    limit,
    raw: true,
    nest: true,
  });

  return rows.map((row) => ({
    user_id: row.user_id,
    full_name: row.user?.full_name,
    email: row.user?.email,
    count: parseInt(row.count, 10) || 0,
  }));
}

async function getUserAnalytics(filters) {
  const userWhere = buildUserWhere(filters);

  const [totalUsers, usersPerStructure, topPresent, topAbsent, topLate] =
    await Promise.all([
      User.count({ where: userWhere }),
      User.findAll({
        attributes: [
          "structure_id",
          [fn("COUNT", col("user_id")), "user_count"],
        ],
        where: userWhere,
        include: [
          {
            model: Structure,
            as: "structure",
            attributes: ["structure_id", "name"],
          },
        ],
        group: ["User.structure_id", "structure.structure_id", "structure.name"],
        raw: true,
        nest: true,
      }),
      topUsersByStatus(filters, "PRESENT"),
      topUsersByStatus(filters, "ABSENT"),
      topUsersByStatus(filters, "LATE"),
    ]);

  return {
    total_users: totalUsers,
    users_per_structure: usersPerStructure.map((row) => ({
      structure_id: row.structure_id,
      name: row.structure?.name || "Unassigned",
      count: parseInt(row.user_count, 10) || 0,
    })),
    top_present: topPresent,
    top_absent: topAbsent,
    top_late: topLate,
  };
}

async function getStructureAnalytics(filters) {
  const structureWhere = filters.structureIds?.length
    ? { structure_id: { [Op.in]: filters.structureIds }, is_active: true }
    : { is_active: true };

  const structures = await Structure.findAll({
    where: structureWhere,
    attributes: ["structure_id", "name", "parent_id", "level"],
    order: [["name", "ASC"]],
    raw: true,
  });

  const results = [];

  for (const structure of structures) {
    const ids = await getDescendantStructureIds(structure.structure_id);
    const scopedFilters = { ...filters, structureIds: ids, structureId: null };

    const eventWhere = { structure_id: { [Op.in]: ids } };
    const userWhere = { structure_id: { [Op.in]: ids }, is_active: true };

    const scheduleIds = await resolveScopedScheduleIds(scopedFilters);
    const scheduleCount =
      scheduleIds === null
        ? await EventSchedule.count()
        : scheduleIds.length;

    const [eventCount, userCount, attendance] = await Promise.all([
      Event.count({ where: eventWhere }),
      User.count({ where: userWhere }),
      countParticipantsByStatus(scopedFilters),
    ]);

    const attTotal =
      attendance.PRESENT + attendance.ABSENT + attendance.LATE;

    results.push({
      structure_id: structure.structure_id,
      name: structure.name,
      parent_id: structure.parent_id,
      level: structure.level,
      user_count: userCount,
      event_count: eventCount,
      schedule_count: scheduleCount,
      present: attendance.PRESENT,
      absent: attendance.ABSENT,
      late: attendance.LATE,
      permitted_absence: attendance.permitted_absence,
      presence_rate: pct(attendance.PRESENT, attTotal),
      absence_rate: pct(attendance.ABSENT, attTotal),
    });
  }

  return {
    structures: results,
    chart_structure_performance: results
      .filter((s) => s.present + s.absent + s.late > 0)
      .slice(0, 12)
      .map((s) => ({
        name: s.name,
        present: s.present,
        absent: s.absent,
        late: s.late,
        presence_rate: s.presence_rate,
      })),
  };
}

async function getDashboardStats(structureId = null) {
  const filters = await parseFilters({
    structure_id: structureId,
    include_children: "true",
  });
  const overview = await getOverview(filters);
  return {
    success: true,
    message: "Dashboard statistics fetched successfully.",
    data: {
      summary: overview,
      filters,
    },
  };
}

async function getDashboardSummary() {
  const filters = await parseFilters({});
  const overview = await getOverview(filters);
  return {
    success: true,
    message: "Dashboard summary fetched successfully.",
    data: { summary: overview },
  };
}

async function getIssueAnalytics(filters) {
  const { getDashboardStats } = require("./issueEscalationService");

  return getDashboardStats({
    structureIds: filters.structureIds,
    department_id: null,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
    status: filters.issueStatus,
    category_id: filters.issueCategoryId,
    priority_id: filters.issuePriorityId,
  });
}

module.exports = {
  getIssueAnalytics,
  parseFilters,
  getOverview,
  getEventAnalytics,
  getScheduleAnalytics,
  getAttendanceAnalytics,
  getUserAnalytics,
  getStructureAnalytics,
  getDashboardStats,
  getDashboardSummary,
};
