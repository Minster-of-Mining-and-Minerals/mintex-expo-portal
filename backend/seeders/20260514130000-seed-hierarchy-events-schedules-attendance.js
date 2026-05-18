"use strict";

/**
 * For every structure in the hierarchy (all rows in `structures`, not soft-deleted):
 * - One demo event (created_by = admin) with a stable description marker for idempotency / undo.
 * - Four schedules covering all `event_schedules.status` values: UPCOMING, ONGOING, COMPLETED, CANCELLED.
 * - Three participants per schedule (PRESENT, LATE, ABSENT attendance patterns) with varied
 *   `invitation_status` across schedules (PENDING, SENT, CONFIRMED, CANCELLED).
 * - Matching `event_attendances` rows (same user/schedule/status as participants).
 *
 * Resolves participants from: active users for that structure first, then admin, then creates
 * synthetic `@event-seed.demo.local` users until three attendees exist.
 *
 * Depends on: migrations + `20251108201545-demo-users` (admin user id below).
 */

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const { QueryTypes, Op } = require("sequelize");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const SEED_MARKER_PREFIX = "SEED:structure-hierarchy-events|";
const SYNTH_EMAIL_DOMAIN = "event-seed.demo.local";

const SCHEDULE_STATUSES = ["COMPLETED", "ONGOING", "UPCOMING", "CANCELLED"];

/** Per-schedule invitation status for users [0], [1], [2] — covers all enum values across the four schedules */
const INVITATION_BY_SCHEDULE_INDEX = [
  ["CONFIRMED", "CONFIRMED", "SENT"],
  ["PENDING", "CONFIRMED", "CONFIRMED"],
  ["SENT", "PENDING", "CONFIRMED"],
  ["CANCELLED", "SENT", "CANCELLED"],
];

function addMinutes(date, minutes) {
  const d = new Date(date.getTime());
  d.setMinutes(d.getMinutes() + minutes);
  return d;
}

function addHours(date, hours) {
  const d = new Date(date.getTime());
  d.setHours(d.getHours() + hours);
  return d;
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function truncate(str, max) {
  if (!str) return "";
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

function uniqueCode(prefix) {
  const body = uuidv4().replace(/-/g, "").slice(0, 12);
  const s = `${prefix}${body}`;
  return s.length > 20 ? s.slice(0, 20) : s;
}

/**
 * Build schedule window + participant attendance rows for 3 users.
 * scheduleIndex: 0=COMPLETED, 1=ONGOING, 2=UPCOMING, 3=CANCELLED
 */
function buildSchedulePayload(scheduleIndex, status, now) {
  let startDate;
  let endDate;
  let checkInStart;
  let checkInEnd;
  const lateAfter = 15;

  if (status === "COMPLETED") {
    startDate = addDays(now, -20);
    startDate.setHours(10, 0, 0, 0);
    endDate = addHours(startDate, 2);
    checkInStart = addMinutes(startDate, -30);
    checkInEnd = addMinutes(startDate, 45);
  } else if (status === "ONGOING") {
    startDate = addHours(now, -2);
    endDate = addHours(now, 4);
    checkInStart = addMinutes(startDate, -15);
    checkInEnd = addHours(endDate, 1);
  } else if (status === "UPCOMING") {
    startDate = addDays(now, 7);
    startDate.setHours(14, 0, 0, 0);
    endDate = addHours(startDate, 2);
    checkInStart = addMinutes(startDate, -30);
    checkInEnd = addMinutes(endDate, 30);
  } else {
    // CANCELLED
    startDate = addDays(now, 30);
    startDate.setHours(9, 0, 0, 0);
    endDate = addHours(startDate, 3);
    checkInStart = addMinutes(startDate, -20);
    checkInEnd = addMinutes(startDate, 60);
  }

  /** [attendance_status, is_checked_in, check_in_method, checked_in_at offset from startDate in minutes (null if no check-in)] */
  let triple;
  if (status === "COMPLETED") {
    triple = [
      ["PRESENT", true, "QR", 10],
      ["LATE", true, "MANUAL", 22],
      ["ABSENT", false, null, null],
    ];
  } else if (status === "ONGOING") {
    triple = [
      ["PRESENT", true, "QR", 5],
      ["LATE", true, "QR", 25],
      ["ABSENT", false, null, null],
    ];
  } else if (status === "UPCOMING") {
    triple = [
      ["ABSENT", false, null, null],
      ["ABSENT", false, null, null],
      ["ABSENT", false, null, null],
    ];
  } else {
    triple = [
      ["ABSENT", false, null, null],
      ["ABSENT", false, null, null],
      ["ABSENT", false, null, null],
    ];
  }

  const participantsMeta = triple.map(([attendanceStatus, isCheckedIn, method, offsetMin], i) => {
    const invitation = INVITATION_BY_SCHEDULE_INDEX[scheduleIndex][i];
    let checkedInAt = null;
    if (isCheckedIn && offsetMin != null) {
      checkedInAt = addMinutes(startDate, offsetMin);
    }
    return {
      attendance_status: attendanceStatus,
      invitation_status: invitation,
      is_checked_in: isCheckedIn,
      check_in_method: method,
      checked_in_at: checkedInAt,
    };
  });

  return {
    title: truncate(`${status} session`, 255),
    start_date: startDate,
    end_date: endDate,
    check_in_start: checkInStart,
    check_in_end: checkInEnd,
    status,
    allow_late_check_in: true,
    late_after_minutes: lateAfter,
    participantsMeta,
  };
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();
    const passwordHash = await bcrypt.hash("password", 10);

    const structures = await sequelize.query(
      `SELECT structure_id, name FROM structures WHERE deleted_at IS NULL ORDER BY level ASC, name ASC`,
      { type: QueryTypes.SELECT }
    );

    if (!structures.length) {
      // eslint-disable-next-line no-console
      console.log(
        "[seed hierarchy events] No structures; skip (create structures first)."
      );
      return;
    }

    const [adminRow] = await sequelize.query(
      `SELECT user_id FROM users WHERE user_id = :id AND deleted_at IS NULL LIMIT 1`,
      { replacements: { id: ADMIN_USER_ID }, type: QueryTypes.SELECT }
    );
    if (!adminRow?.user_id) {
      throw new Error(
        "[seed hierarchy events] Admin user not found. Run demo-users seeder first."
      );
    }

    for (const row of structures) {
      const structureId = row.structure_id;
      const structureName = row.name || "Structure";

      const [existing] = await sequelize.query(
        `SELECT event_id FROM events WHERE structure_id = :sid AND description LIKE :pat LIMIT 1`,
        {
          replacements: {
            sid: structureId,
            pat: `${SEED_MARKER_PREFIX}${structureId}%`,
          },
          type: QueryTypes.SELECT,
        }
      );

      if (existing?.event_id) {
        // eslint-disable-next-line no-console
        console.log(
          `[seed hierarchy events] Skip structure ${structureId} (seed event exists).`
        );
        continue;
      }

      let userRows = await sequelize.query(
        `SELECT user_id FROM users
         WHERE deleted_at IS NULL AND is_active = true
           AND (structure_id = :sid OR user_id = :admin)
         ORDER BY CASE WHEN structure_id = :sid THEN 0 ELSE 1 END, created_at ASC
         LIMIT 3`,
        {
          replacements: { sid: structureId, admin: ADMIN_USER_ID },
          type: QueryTypes.SELECT,
        }
      );

      let participantIds = userRows.map((u) => u.user_id);
      const syntheticIds = [];

      while (participantIds.length < 3) {
        const uid = uuidv4();
        const email = `seed.${structureId.slice(0, 8)}.${participantIds.length}.${uid.slice(0, 8)}@${SYNTH_EMAIL_DOMAIN}`;
        await queryInterface.bulkInsert("users", [
          {
            user_id: uid,
            full_name: truncate(`Event seed user ${participantIds.length + 1}`, 100),
            email,
            password: passwordHash,
            phone_number: null,
            profile_image: null,
            is_first_logged_in: false,
            last_login_at: null,
            password_changed_at: null,
            is_active: true,
            structure_id: structureId,
            otp: null,
            otp_expiry: null,
            created_at: now,
            updated_at: now,
            deleted_at: null,
          },
        ]);
        syntheticIds.push(uid);
        participantIds.push(uid);
      }

      participantIds = participantIds.slice(0, 3);

      const eventId = uuidv4();
      const description = `${SEED_MARKER_PREFIX}${structureId}\nAuto-generated hierarchy demo (schedules + participants + attendance).`;

      await queryInterface.bulkInsert("events", [
        {
          event_id: eventId,
          structure_id: structureId,
          title: truncate(`Hierarchy demo — ${structureName}`, 255),
          description,
          is_active: true,
          created_by: ADMIN_USER_ID,
          created_at: now,
          updated_at: now,
        },
      ]);

      for (let s = 0; s < SCHEDULE_STATUSES.length; s++) {
        const status = SCHEDULE_STATUSES[s];
        const payload = buildSchedulePayload(s, status, now);
        const scheduleId = uuidv4();

        await queryInterface.bulkInsert("event_schedules", [
          {
            schedule_id: scheduleId,
            event_id: eventId,
            title: payload.title,
            start_date: payload.start_date,
            end_date: payload.end_date,
            check_in_start: payload.check_in_start,
            check_in_end: payload.check_in_end,
            session_link: truncate(`https://meet.example.com/${structureName.replace(/\s+/g, "-").toLowerCase()}`, 255),
            status: payload.status,
            allow_late_check_in: payload.allow_late_check_in,
            late_after_minutes: payload.late_after_minutes,
            created_at: now,
            updated_at: now,
          },
        ]);

        const participantBulk = [];
        const attendanceBulk = [];

        for (let i = 0; i < 3; i++) {
          const userId = participantIds[i];
          const meta = payload.participantsMeta[i];
          const participantId = uuidv4();
          const attendanceId = uuidv4();

          participantBulk.push({
            participant_id: participantId,
            user_id: userId,
            schedule_id: scheduleId,
            attendance_code: uniqueCode("C"),
            qr_token: `seed-qr-${uuidv4()}`,
            invitation_status: meta.invitation_status,
            attendance_status: meta.attendance_status,
            is_checked_in: meta.is_checked_in,
            checked_in_at: meta.checked_in_at,
            check_in_method: meta.check_in_method,
            created_at: now,
            updated_at: now,
          });

          attendanceBulk.push({
            attendance_id: attendanceId,
            user_id: userId,
            schedule_id: scheduleId,
            attendance_status: meta.attendance_status,
            checked_in_at: meta.checked_in_at,
            check_in_method: meta.check_in_method,
            created_at: now,
            updated_at: now,
          });
        }

        await queryInterface.bulkInsert("event_participants", participantBulk);
        await queryInterface.bulkInsert("event_attendances", attendanceBulk);
      }

      // eslint-disable-next-line no-console
      console.log(
        `[seed hierarchy events] structure="${structureName}" event=${eventId} schedules=4 participants+attendance per schedule=3`
      );
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete(
      "events",
      { description: { [Op.like]: `${SEED_MARKER_PREFIX}%` } },
      {}
    );

    await queryInterface.bulkDelete(
      "users",
      { email: { [Op.like]: `%@${SYNTH_EMAIL_DOMAIN}` } },
      {}
    );
  },
};
