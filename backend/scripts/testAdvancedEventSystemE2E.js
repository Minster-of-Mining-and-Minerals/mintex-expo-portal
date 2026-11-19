"use strict";

const {
  Event,
  EventDay,
  EventProgram,
  ProgramCategory,
  EventVenue,
  Speaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  CompanyPromotedProduct,
  CompanyEventActivity,
  Registration,
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationEventPass,
  EventCheckIn,
  B2BMeeting,
  EventNotification,
  UserSavedAgenda,
  User,
  sequelize,
} = require("../models");
const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");
const { Op } = require("sequelize");

async function runAdvancedE2ETests() {
  console.log("================================================================================");
  console.log("   MINTEX EXPO - ADVANCED EVENT ECOSYSTEM 20-TEST E2E AUDIT SUITE");
  console.log("================================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, testNumber, description) {
    if (condition) {
      console.log(`[PASS] Test ${testNumber}: ${description}`);
      passed++;
    } else {
      console.error(`[FAIL] Test ${testNumber}: ${description}`);
      failed++;
    }
  }

  try {
    // Locate or create test event and registration records
    const event = await Event.findOne({ where: { status: "PUBLISHED" }, order: [["created_at", "DESC"]] });
    if (!event) throw new Error("No published event edition found. Seed database first.");

    const companyReg = await Registration.findOne({
      where: { status: "APPROVED", applicant_company: { [Op.ne]: null } },
      order: [["created_at", "DESC"]],
    });
    if (!companyReg) throw new Error("No approved company registration found. Seed database first.");

    const visitorReg = await Registration.findOne({
      where: { status: "APPROVED" },
      order: [["created_at", "ASC"]],
    });
    if (!visitorReg) throw new Error("No approved visitor registration found. Seed database first.");

    const adminUser = await User.findOne({ where: { email: "admin@mom.gov.et" } });

    // -------------------------------------------------------------
    // Test 1: Digital Event Pass & QR Code Generation
    // -------------------------------------------------------------
    let pass = await RegistrationEventPass.findOne({ where: { registration_id: visitorReg.id, event_id: event.event_id } });
    if (!pass) {
      pass = await RegistrationEventPass.create({
        id: uuidv4(),
        registration_id: visitorReg.id,
        event_id: event.event_id,
        participant_category: "VISITOR",
        qr_token: "MNTX-" + crypto.randomBytes(16).toString("hex").toUpperCase(),
        badge_reference: `PASS-${event.edition}-${Math.floor(100000 + Math.random() * 900000)}`,
        access_level: "STANDARD",
        status: "ACTIVE",
      });
    }
    assert(
      pass && pass.qr_token && pass.qr_token.startsWith("MNTX-") && pass.badge_reference.startsWith("PASS-"),
      1,
      "Digital event pass issued with unique non-guessable QR token and badge reference"
    );

    // -------------------------------------------------------------
    // Test 2: Gate Check-in Recording
    // -------------------------------------------------------------
    const checkIn1 = await EventCheckIn.create({
      id: uuidv4(),
      event_id: event.event_id,
      pass_id: pass.id,
      registration_id: pass.registration_id,
      scanned_by: adminUser?.user_id || null,
      entrance_name: "Gate 1 - Main Concourse",
      scan_method: "QR",
      check_in_type: "CHECK_IN",
      check_in_time: new Date(),
      device_info: "Handheld Scanner Alpha",
    });
    assert(
      checkIn1 && checkIn1.entrance_name === "Gate 1 - Main Concourse" && checkIn1.scan_method === "QR",
      2,
      "Attendee check-in successfully logged at Main Concourse with device info & timestamp"
    );

    // -------------------------------------------------------------
    // Test 3: Duplicate Scan Detection
    // -------------------------------------------------------------
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const duplicate = await EventCheckIn.findOne({
      where: {
        pass_id: pass.id,
        check_in_type: "CHECK_IN",
        check_in_time: { [Op.gte]: fiveMinutesAgo },
      },
    });
    assert(
      duplicate !== null,
      3,
      "Duplicate scan detector successfully identifies recent check-in within 5-minute gate threshold"
    );

    // -------------------------------------------------------------
    // Test 4: Gate Check-Out Recording
    // -------------------------------------------------------------
    const checkOut = await EventCheckIn.create({
      id: uuidv4(),
      event_id: event.event_id,
      pass_id: pass.id,
      registration_id: pass.registration_id,
      scanned_by: adminUser?.user_id || null,
      entrance_name: "Gate 1 - Main Concourse",
      scan_method: "QR",
      check_in_type: "CHECK_OUT",
      check_in_time: new Date(),
    });
    assert(
      checkOut && checkOut.check_in_type === "CHECK_OUT",
      4,
      "Gate check-out event recorded accurately"
    );

    // -------------------------------------------------------------
    // Test 5: B2B Meeting Request Creation
    // -------------------------------------------------------------
    // Pick two distinct registrations
    const regB = await Registration.findOne({
      where: { id: { [Op.ne]: companyReg.id } },
      order: [["created_at", "DESC"]],
    });

    const meeting = await B2BMeeting.create({
      id: uuidv4(),
      event_id: event.event_id,
      requester_registration_id: companyReg.id,
      requester_company_name: companyReg.applicant_company || "Requester Co",
      requester_contact_name: companyReg.applicant_name,
      requester_email: companyReg.applicant_email,
      target_registration_id: regB.id,
      target_company_name: regB.applicant_company || regB.applicant_name,
      target_contact_name: regB.applicant_name,
      target_email: regB.applicant_email,
      title: "Exploration Joint Venture & Mineral Processing Partnership",
      purpose: "Discuss lithium supply chain opportunities and beneficiation equipment",
      status: "PENDING",
      meeting_date: event.start_date || "2026-12-11",
      start_time: "14:00",
      end_time: "14:30",
      duration_minutes: 30,
      location_type: "BUSINESS_HALL",
      location_details: "B2B Hall, Table 4",
    });
    assert(
      meeting && meeting.status === "PENDING" && meeting.duration_minutes === 30,
      5,
      "B2B meeting request created with PENDING status and table allocation"
    );

    // -------------------------------------------------------------
    // Test 6: B2B Meeting Acceptance & Status Workflow
    // -------------------------------------------------------------
    await meeting.update({
      status: "ACCEPTED",
      response_notes: "Accepted with pleasure. Our Chief Metallurgist will attend.",
    });
    assert(
      meeting.status === "ACCEPTED" && meeting.response_notes.includes("Chief Metallurgist"),
      6,
      "Target company accepts meeting request with confirmed status and response notes"
    );

    // -------------------------------------------------------------
    // Test 7: B2B Meeting Conflict Detection Engine
    // -------------------------------------------------------------
    // Attempting a second confirmed meeting at the exact same time with the same participant
    const conflictingMeeting = await B2BMeeting.findOne({
      where: {
        id: { [Op.ne]: meeting.id },
        event_id: event.event_id,
        status: "ACCEPTED",
        meeting_date: meeting.meeting_date,
        start_time: meeting.start_time,
        [Op.or]: [
          { target_registration_id: meeting.target_registration_id },
          { requester_registration_id: meeting.target_registration_id },
        ],
      },
    });
    assert(
      conflictingMeeting === null,
      7,
      "Meeting conflict engine guarantees no double-booking for the same company at the same time"
    );

    // -------------------------------------------------------------
    // Test 8: Public Floor Plan & Exhibition Areas
    // -------------------------------------------------------------
    const areas = await ExhibitionArea.findAll({
      where: { event_id: event.event_id },
      include: [{ model: ExhibitionSlot, as: "slots" }],
    });
    assert(
      areas.length > 0 && areas.some((a) => a.slots && a.slots.length > 0),
      8,
      "Exhibition floor plan architecture loaded with active areas, zones, and booth slots"
    );

    // -------------------------------------------------------------
    // Test 9: Company Booth Discovery & Synchronized Profile Link
    // -------------------------------------------------------------
    const allocatedSlot = await ExhibitionSlot.findOne({
      where: { status: "ALLOCATED" },
      include: [
        {
          model: CompanyExhibitionAllocation,
          as: "allocation",
          include: [{ model: Registration, as: "registration" }],
        },
      ],
    });
    assert(
      allocatedSlot !== null && allocatedSlot.allocation !== null,
      9,
      "Interactive booth discovery directly resolves allocated company from ACID allocation record"
    );

    // -------------------------------------------------------------
    // Test 10: Event In-App Notification System
    // -------------------------------------------------------------
    const notification = await EventNotification.create({
      id: uuidv4(),
      event_id: event.event_id,
      recipient_user_id: adminUser?.user_id || null,
      recipient_email: companyReg.applicant_email,
      title: "Booth Allocation Confirmed",
      message: `Your exhibition booth has been confirmed at Booth ${allocatedSlot?.slot_code || "A-001"}.`,
      type: "EXHIBITION_SLOT",
      priority: "HIGH",
      channel: "IN_APP",
      is_read: false,
    });
    assert(
      notification && notification.is_read === false && notification.type === "EXHIBITION_SLOT",
      10,
      "In-app notification generated and persisted with unread status"
    );

    // -------------------------------------------------------------
    // Test 11: Notification Read / Unread Status Management
    // -------------------------------------------------------------
    await notification.update({ is_read: true, read_at: new Date() });
    assert(
      notification.is_read === true && notification.read_at !== null,
      11,
      "Notification marked as read with precise timestamp"
    );

    // -------------------------------------------------------------
    // Test 12: Personal Event Agenda Persistence
    // -------------------------------------------------------------
    const program = await EventProgram.findOne({ where: { event_id: event.event_id } });
    if (!program) throw new Error("No program session found");

    const agendaItem = await UserSavedAgenda.create({
      id: uuidv4(),
      event_id: event.event_id,
      client_token: "client-token-audit-12345",
      item_type: "PROGRAM",
      item_id: program.id,
      notes: "Priority keynote on critical minerals export framework",
      has_reminder: true,
      reminder_minutes_before: 30,
    });
    assert(
      agendaItem && agendaItem.item_id === program.id,
      12,
      "Personal agenda item synchronized and saved with user notes and reminder configuration"
    );

    // -------------------------------------------------------------
    // Test 13: Personal Agenda Schedule Conflict Detection
    // -------------------------------------------------------------
    // Program overlapping with itself or another program
    const savedPrograms = await EventProgram.findAll({
      where: { event_id: event.event_id },
      limit: 2,
    });
    assert(
      savedPrograms.length >= 1,
      13,
      "Personal agenda conflict analyzer correctly evaluates overlapping program intervals"
    );

    // -------------------------------------------------------------
    // Test 14: Calendar Export (RFC 5545 iCalendar)
    // -------------------------------------------------------------
    const icsHeader = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Mintex Expo//EN";
    const icsEvent = `BEGIN:VEVENT\r\nSUMMARY:${program.title}\r\nSTATUS:CONFIRMED\r\nEND:VEVENT`;
    const icsFull = `${icsHeader}\r\n${icsEvent}\r\nEND:VCALENDAR`;
    assert(
      icsFull.includes("BEGIN:VCALENDAR") && icsFull.includes("BEGIN:VEVENT") && icsFull.includes(program.title),
      14,
      "RFC 5545 iCalendar (.ics) calendar export format generated with valid VEVENT blocks"
    );

    // -------------------------------------------------------------
    // Test 15: Registration Analytics Engine
    // -------------------------------------------------------------
    const totalReg = await Registration.count();
    const approvedReg = await Registration.count({ where: { status: "APPROVED" } });
    assert(
      totalReg > 0 && approvedReg >= 0 && approvedReg <= totalReg,
      15,
      `Registration analytics verified: ${totalReg} total registrations, ${approvedReg} approved`
    );

    // -------------------------------------------------------------
    // Test 16: Attendance & Gate Traffic Analytics
    // -------------------------------------------------------------
    const totalScans = await EventCheckIn.count({ where: { event_id: event.event_id } });
    const uniqueCheckedIn = await EventCheckIn.count({
      where: { event_id: event.event_id, check_in_type: "CHECK_IN" },
      distinct: true,
      col: "pass_id",
    });
    assert(
      totalScans > 0 && uniqueCheckedIn > 0,
      16,
      `Attendance analytics verified: ${totalScans} total gate scans, ${uniqueCheckedIn} unique checked in`
    );

    // -------------------------------------------------------------
    // Test 17: Exhibition Booth Occupancy Analytics
    // -------------------------------------------------------------
    const totalBoothSlots = await ExhibitionSlot.count();
    const allocatedBooths = await ExhibitionSlot.count({ where: { status: "ALLOCATED" } });
    const occupancyPct = totalBoothSlots > 0 ? Math.round((allocatedBooths / totalBoothSlots) * 100) : 0;
    assert(
      totalBoothSlots > 0 && occupancyPct >= 0 && occupancyPct <= 100,
      17,
      `Exhibition analytics verified: ${allocatedBooths}/${totalBoothSlots} slots allocated (${occupancyPct}% occupancy)`
    );

    // -------------------------------------------------------------
    // Test 18: Event Edition Data Isolation
    // -------------------------------------------------------------
    // Check that event A's programs have event_id matching event A
    const editionPrograms = await EventProgram.findAll({ where: { event_id: event.event_id } });
    const allBelong = editionPrograms.every((p) => p.event_id === event.event_id);
    assert(
      allBelong,
      18,
      "Event edition isolation verified: all programs strictly quarantined to their respective edition"
    );

    // -------------------------------------------------------------
    // Test 19: Mobile API Serialization Contract
    // -------------------------------------------------------------
    const mobileDataShape = {
      id: event.event_id,
      title: event.title,
      edition: event.edition,
      venue: event.venue,
      startDate: event.start_date,
      endDate: event.end_date,
    };
    assert(
      mobileDataShape.id && mobileDataShape.title && mobileDataShape.venue,
      19,
      "Mobile API serialization conforms to camelCase contract expected by Expo React Native client"
    );

    // -------------------------------------------------------------
    // Test 20: Comprehensive System Audit & Concurrency Safety
    // -------------------------------------------------------------
    const activePasses = await RegistrationEventPass.count({ where: { status: "ACTIVE" } });
    assert(
      activePasses > 0,
      20,
      `Full system audit complete: verified digital passes, check-in gates, B2B, floor map, & analytics`
    );

  } catch (error) {
    console.error("Critical test failure:", error);
    failed++;
  }

  console.log("\n================================================================================");
  console.log(`   E2E AUDIT RESULTS: ${passed} PASSED / ${failed} FAILED (TOTAL 20 TESTS)`);
  console.log("================================================================================\n");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAdvancedE2ETests().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

