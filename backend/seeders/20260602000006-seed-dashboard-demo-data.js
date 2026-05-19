"use strict";

/**
 * Rich dashboard demo data using existing structures and users.
 * - Multiple events per structure spread over 12 months
 * - Many completed / ongoing / upcoming sessions
 * - Large participant pools with PRESENT / ABSENT / LATE + permitted absences
 *
 * Marker: SEED:dashboard-demo| in event.description (safe to re-run / undo)
 */

const { v4: uuidv4 } = require("uuid");
const { QueryTypes, Op } = require("sequelize");
const { getDescendantStructureIds } = require("../utils/structureTree");

const ADMIN_USER_ID = "00000000-0000-4000-8000-000000000001";
const SEED_MARKER = "SEED:dashboard-demo|";

const EVENT_TITLES = [
  "Golden Monday Town Hall",
  "Quarterly Planning Session",
  "Leadership Alignment Forum",
  "Staff Development Workshop",
  "Policy Review Meeting",
  "Community Outreach Briefing",
  "Annual Performance Review",
  "Strategic Planning Retreat",
];

const SESSION_TOPICS = [
  "Opening plenary",
  "Breakout — operations",
  "Breakout — finance",
  "Team sync",
  "Training module A",
  "Training module B",
  "Closing session",
  "Executive briefing",
  "Department stand-up",
  "Workshop day 1",
  "Workshop day 2",
];

function addMinutes(d, m) {
  const x = new Date(d.getTime());
  x.setMinutes(x.getMinutes() + m);
  return x;
}
function addHours(d, h) {
  const x = new Date(d.getTime());
  x.setHours(x.getHours() + h);
  return x;
}
function addDays(d, days) {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + days);
  return x;
}
function addMonths(d, months) {
  const x = new Date(d.getTime());
  x.setMonth(x.getMonth() + months);
  return x;
}
function truncate(s, max) {
  if (!s) return "";
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}
function uniqueCode() {
  return uuidv4().replace(/-/g, "").slice(0, 16).toUpperCase();
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function attendanceRoll(isCompleted) {
  if (!isCompleted) {
    return { status: "ABSENT", checkedIn: false, method: null, at: null };
  }
  const r = Math.random();
  if (r < 0.58) {
    const at = addMinutes(new Date(), -Math.floor(Math.random() * 50000));
    return { status: "PRESENT", checkedIn: true, method: pick(["QR", "MANUAL"]), at };
  }
  if (r < 0.78) {
    return { status: "ABSENT", checkedIn: false, method: null, at: null };
  }
  const at = addMinutes(new Date(), -Math.floor(Math.random() * 50000));
  return { status: "LATE", checkedIn: true, method: pick(["QR", "MANUAL"]), at };
}

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const now = new Date();

    const [existing] = await sequelize.query(
      `SELECT event_id FROM events WHERE description LIKE :pat LIMIT 1`,
      { replacements: { pat: `${SEED_MARKER}%` }, type: QueryTypes.SELECT }
    );
    if (existing?.event_id) {
      console.log("[seed dashboard] Already seeded; skip.");
      return;
    }

    const structures = await sequelize.query(
      `SELECT structure_id, name, level FROM structures WHERE deleted_at IS NULL ORDER BY name`,
      { type: QueryTypes.SELECT }
    );
    const allUsers = await sequelize.query(
      `SELECT user_id, structure_id, full_name FROM users
       WHERE deleted_at IS NULL AND is_active = true`,
      { type: QueryTypes.SELECT }
    );
    const categories = await sequelize.query(
      `SELECT category_id, name FROM attendance_permission_categories WHERE is_active = true`,
      { type: QueryTypes.SELECT }
    );

    if (!structures.length) {
      console.log("[seed dashboard] No structures; skip.");
      return;
    }
    if (!allUsers.length) {
      throw new Error("[seed dashboard] No active users found.");
    }

    const usersByStructure = new Map();
    for (const u of allUsers) {
      if (!u.structure_id) continue;
      if (!usersByStructure.has(u.structure_id)) {
        usersByStructure.set(u.structure_id, []);
      }
      usersByStructure.get(u.structure_id).push(u.user_id);
    }

    async function usersForStructure(structureId) {
      const ids = await getDescendantStructureIds(structureId);
      const pool = new Set();
      for (const sid of ids) {
        const list = usersByStructure.get(sid) || [];
        list.forEach((uid) => pool.add(uid));
      }
      let arr = [...pool];
      if (arr.length < 8) {
        arr = shuffle(allUsers.map((u) => u.user_id)).slice(
          0,
          Math.min(allUsers.length, 12)
        );
      }
      return arr;
    }

    const eventsBulk = [];
    const schedulesBulk = [];
    const participantsBulk = [];

    let eventCount = 0;
    let scheduleCount = 0;
    let participantCount = 0;

    for (const structure of structures) {
      const pool = await usersForStructure(structure.structure_id);
      const eventsPerStructure = 4;

      for (let e = 0; e < eventsPerStructure; e++) {
        const eventId = uuidv4();
        const monthsAgo = 11 - Math.floor((e / eventsPerStructure) * 11);
        const eventCreated = addMonths(now, -monthsAgo);
        eventCreated.setDate(1 + Math.floor(Math.random() * 20));

        eventsBulk.push({
          event_id: eventId,
          structure_id: structure.structure_id,
          title: truncate(
            `${pick(EVENT_TITLES)} — ${structure.name}`,
            255
          ),
          description: `${SEED_MARKER}${structure.structure_id}\nDashboard visualization seed event ${e + 1}.`,
          is_active: Math.random() > 0.08,
          created_by: ADMIN_USER_ID,
          created_at: eventCreated,
          updated_at: now,
        });
        eventCount++;

        const completedCount = 6 + Math.floor(Math.random() * 4);
        const ongoingCount = 1;
        const upcomingCount = 2 + Math.floor(Math.random() * 2);

        const schedulePlans = [
          ...Array.from({ length: completedCount }, () => "COMPLETED"),
          ...Array.from({ length: ongoingCount }, () => "ONGOING"),
          ...Array.from({ length: upcomingCount }, () => "UPCOMING"),
        ];

        for (let si = 0; si < schedulePlans.length; si++) {
          const status = schedulePlans[si];
          const scheduleId = uuidv4();
          let startDate;
          let endDate;

          if (status === "COMPLETED") {
            const monthOffset = -(completedCount - si + Math.floor(Math.random() * 2));
            startDate = addMonths(now, monthOffset);
            startDate.setDate(5 + Math.floor(Math.random() * 18));
            startDate.setHours(8 + Math.floor(Math.random() * 8), 0, 0, 0);
            endDate = addHours(startDate, 2 + Math.floor(Math.random() * 3));
          } else if (status === "ONGOING") {
            startDate = addHours(now, -3);
            endDate = addHours(now, 5);
          } else {
            startDate = addDays(now, 5 + si * 3);
            startDate.setHours(10, 0, 0, 0);
            endDate = addHours(startDate, 2);
          }

          const closureStatus =
            status === "COMPLETED"
              ? Math.random() > 0.35
                ? "CLOSED"
                : "PENDING_CLOSURE"
              : "NOT_APPLICABLE";

          schedulesBulk.push({
            schedule_id: scheduleId,
            event_id: eventId,
            title: truncate(`${pick(SESSION_TOPICS)} (${status})`, 255),
            start_date: startDate,
            end_date: endDate,
            check_in_start: addMinutes(startDate, -30),
            check_in_end: addMinutes(endDate, 30),
            session_link: truncate(
              `https://meet.landauthority.gov/session/${scheduleId.slice(0, 8)}`,
              255
            ),
            status,
            closure_status: closureStatus,
            closed_at: closureStatus === "CLOSED" ? endDate : null,
            closed_by: closureStatus === "CLOSED" ? ADMIN_USER_ID : null,
            allow_late_check_in: true,
            late_after_minutes: 15,
            created_at: now,
            updated_at: now,
          });
          scheduleCount++;

          const participantTarget = Math.min(
            pool.length,
            status === "COMPLETED" ? 10 + Math.floor(Math.random() * 8) : 6
          );
          const chosen = shuffle(pool).slice(0, participantTarget);

          for (const userId of chosen) {
            const att = attendanceRoll(status === "COMPLETED");
            let absenceCategoryId = null;
            let absenceDescription = null;
            let absenceGrantedBy = null;
            let absenceGrantedAt = null;

            if (
              status === "COMPLETED" &&
              att.status === "ABSENT" &&
              categories.length &&
              Math.random() < 0.45
            ) {
              const cat = pick(categories);
              absenceCategoryId = cat.category_id;
              absenceDescription = `Permitted: ${cat.name} — dashboard seed justification.`;
              absenceGrantedBy = ADMIN_USER_ID;
              absenceGrantedAt = addDays(endDate, 1);
            }

            participantsBulk.push({
              participant_id: uuidv4(),
              user_id: userId,
              schedule_id: scheduleId,
              attendance_code: uniqueCode(),
              qr_token: `dash-${uuidv4()}`,
              invitation_status: pick([
                "CONFIRMED",
                "SENT",
                "CONFIRMED",
                "PENDING",
              ]),
              attendance_status: att.status,
              is_checked_in: att.checkedIn,
              checked_in_at: att.at,
              check_in_method: att.method,
              absence_permission_category_id: absenceCategoryId,
              absence_permission_description: absenceDescription,
              absence_permission_granted_by: absenceGrantedBy,
              absence_permission_granted_at: absenceGrantedAt,
              created_at: now,
              updated_at: now,
            });
            participantCount++;
          }
        }
      }
    }

    const BATCH = 400;
    for (let i = 0; i < eventsBulk.length; i += BATCH) {
      await queryInterface.bulkInsert(
        "events",
        eventsBulk.slice(i, i + BATCH)
      );
    }
    for (let i = 0; i < schedulesBulk.length; i += BATCH) {
      await queryInterface.bulkInsert(
        "event_schedules",
        schedulesBulk.slice(i, i + BATCH)
      );
    }
    for (let i = 0; i < participantsBulk.length; i += BATCH) {
      await queryInterface.bulkInsert(
        "event_participants",
        participantsBulk.slice(i, i + BATCH)
      );
    }

    console.log(
      `[seed dashboard] Created events=${eventCount} schedules=${scheduleCount} participants=${participantCount}`
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "events",
      { description: { [Op.like]: `${SEED_MARKER}%` } },
      {}
    );
  },
};
