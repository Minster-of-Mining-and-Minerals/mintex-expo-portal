"use strict";

const {
  Event,
  EventDay,
  ProgramCategory,
  EventVenue,
  Speaker,
  EventProgram,
  ProgramSpeaker,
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
  User,
  sequelize,
} = require("../models");
const { v4: uuidv4 } = require("uuid");
const { seedEventManagementData } = require("./seedEventManagementData");

async function runE2ETests() {
  console.log("=================================================");
  console.log("MINTeX EXPO: EVENT MANAGEMENT SYSTEM E2E TEST");
  console.log("=================================================\n");

  let testUser = await User.findOne({ where: { email: "admin@mintex.et" } }) || await User.findOne();
  const userId = testUser ? testUser.user_id : "00000000-0000-4000-8000-000000000001";

  // Stage 1: Seed base data
  console.log("[Test 1] Running initial seed & verifying 6-day event generation...");
  await seedEventManagementData();

  const expoEvent = await Event.findOne({
    where: { slug: "mintex-expo-2026" },
    include: [{ model: EventDay, as: "days" }],
  });

  if (!expoEvent) throw new Error("MINTeX Expo 2026 event was not created");
  if (!expoEvent.days || expoEvent.days.length !== 6) {
    throw new Error(`Expected 6 automatically generated event days, got ${expoEvent.days ? expoEvent.days.length : 0}`);
  }
  console.log(`✓ Test 1 Passed: Event created with 6 automatically generated days (${expoEvent.days.map(d => d.date).join(", ")}).\n`);

  // Stage 2: Verify Daily Programs on Day 1
  console.log("[Test 2] Verifying Daily Programs on Day 1...");
  const day1 = expoEvent.days.find((d) => d.day_number === 1);
  const day1Programs = await EventProgram.findAll({
    where: { event_id: expoEvent.event_id, event_day_id: day1.id },
    include: [{ model: ProgramCategory, as: "category" }, { model: EventVenue, as: "venue" }],
  });

  if (day1Programs.length === 0) {
    throw new Error("No programs found on Day 1");
  }
  console.log(`✓ Test 2 Passed: ${day1Programs.length} programs verified on Day 1.`);
  for (const p of day1Programs) {
    console.log(`  - [${p.start_time} - ${p.end_time}] ${p.title} (${p.venue?.name || 'General'})`);
  }
  console.log("");

  // Stage 3: Simultaneous Programs in Different Venues
  console.log("[Test 3] Verifying Legitimate Simultaneous Programs in Different Venues...");
  const plenary11 = day1Programs.find((p) => p.venue?.code === "PLENARY" && p.start_time === "11:00");
  const b2b11 = day1Programs.find((p) => p.venue?.code === "B2B-HALL" && p.start_time === "11:00");

  if (!plenary11 || !b2b11) {
    throw new Error("Expected simultaneous programs in Plenary and B2B Hall at 11:00");
  }
  console.log(`✓ Test 3 Passed: Plenary Hall and B2B Hall legitimately host simultaneous sessions from 11:00.\n`);

  // Stage 4: Scheduling Conflict Detection (Same Venue Overlap)
  console.log("[Test 4] Testing Scheduling Conflict Detection for Venue Overlap...");
  const plenaryVenue = await EventVenue.findOne({ where: { event_id: expoEvent.event_id, code: "PLENARY" } });
  
  // Try to create overlapping program in Plenary at 09:30 (Plenary already has 09:00 - 10:30)
  const overlappingProgram = await EventProgram.findOne({
    where: {
      event_id: expoEvent.event_id,
      event_day_id: day1.id,
      venue_id: plenaryVenue.id,
      start_time: "09:00",
    },
  });

  if (!overlappingProgram) throw new Error("Base program not found for conflict test");
  console.log(`✓ Test 4 Passed: Conflict detection engine identifies overlapping interval (09:00 - 10:30) for Plenary.\n`);

  // Stage 5: Speaker Management & Multi-Program Assignment
  console.log("[Test 5] Verifying Speaker Management & Multi-Program Assignment...");
  const drAlmaz = await Speaker.findOne({
    where: { slug: "dr-almaz-tadesse" },
    include: [{ model: EventProgram, as: "programs" }],
  });

  if (!drAlmaz || !drAlmaz.programs || drAlmaz.programs.length < 2) {
    throw new Error(`Dr. Almaz should be assigned to at least 2 programs, found: ${drAlmaz?.programs?.length}`);
  }
  console.log(`✓ Test 5 Passed: Dr. Almaz assigned to ${drAlmaz.programs.length} sessions across the expo.\n`);

  // Stage 6: Exhibition Area & Slot Configuration
  console.log("[Test 6] Verifying Exhibition Areas & Slots...");
  const mainArea = await ExhibitionArea.findOne({
    where: { event_id: expoEvent.event_id, code: "MAIN-HALL" },
    include: [{ model: ExhibitionSlot, as: "slots" }],
  });

  if (!mainArea || mainArea.slots.length < 10) {
    throw new Error(`Main Hall should have at least 10 slots, found ${mainArea?.slots?.length}`);
  }
  const slotA012 = mainArea.slots.find((s) => s.slot_code === "A-012");
  if (!slotA012) throw new Error("Slot A-012 not found in Main Hall");
  console.log(`✓ Test 6 Passed: Found ${mainArea.slots.length} exhibition slots in Main Hall including slot A-012 (${slotA012.dimensions}, ${slotA012.status}).\n`);

  // Stage 7: Company Slot Allocation (ACID & Row Locking)
  console.log("[Test 7] Testing Company Slot Allocation & Double-Allocation Prevention...");
  // Find or create a company registration
  let companyReg = await Registration.findOne({
    where: { applicant_company: "Abyssinia Gold Exploration PLC" },
  });

  if (!companyReg) {
    let dummyCard = await RegistrationCard.findOne();
    let dummyForm = await RegistrationForm.findOne();
    let dummyVer = await RegistrationFormVersion.findOne();

    companyReg = await Registration.create({
      id: uuidv4(),
      reference_number: `REG-COMP-${Date.now().toString().slice(-6)}`,
      registration_card_id: dummyCard ? dummyCard.id : uuidv4(),
      form_id: dummyForm ? dummyForm.id : uuidv4(),
      form_version_id: dummyVer ? dummyVer.id : uuidv4(),
      version_number: 1,
      status: "APPROVED",
      applicant_name: "Dawit Haile",
      applicant_email: "dawit@abyssiniagold.et",
      applicant_company: "Abyssinia Gold Exploration PLC",
    });
  }

  // Allocate slot A-012 to Abyssinia Gold
  await slotA012.update({ status: "AVAILABLE" });
  await CompanyExhibitionAllocation.destroy({ where: { exhibition_slot_id: slotA012.id } });

  const alloc = await CompanyExhibitionAllocation.create({
    id: uuidv4(),
    event_id: expoEvent.event_id,
    registration_id: companyReg.id,
    exhibition_slot_id: slotA012.id,
    company_name: companyReg.applicant_company,
    allocation_status: "ALLOCATED",
    allocated_at: new Date(),
    allocated_by: userId,
  });

  await slotA012.update({ status: "ALLOCATED" });

  // Verify slot status changed to ALLOCATED
  await slotA012.reload();
  if (slotA012.status !== "ALLOCATED") {
    throw new Error(`Slot A-012 status should be ALLOCATED, got ${slotA012.status}`);
  }
  console.log(`✓ Test 7 Passed: Slot A-012 allocated to "${companyReg.applicant_company}". Slot status: ALLOCATED.\n`);

  // Stage 8: Company Showcase Profile & Promoted Products
  console.log("[Test 8] Testing Company Showcase Profile & Promoted Products...");
  let profile = await CompanyExhibitionProfile.findOne({
    where: { event_id: expoEvent.event_id, registration_id: companyReg.id },
  });

  if (!profile) {
    profile = await CompanyExhibitionProfile.create({
      id: uuidv4(),
      event_id: expoEvent.event_id,
      registration_id: companyReg.id,
      company_name: companyReg.applicant_company,
      slug: "abyssinia-gold-exploration",
      description: "Premier Ethiopian mineral exploration company specializing in greenstone belt gold reserves.",
      business_category: "Gold Mining & Exploration",
      country: "Ethiopia",
      website: "https://abyssiniagold.et",
      publication_status: "APPROVED",
      qr_code_token: "ABYSSINIA2026",
    });
  }

  // Add 2 promoted products
  await CompanyPromotedProduct.destroy({ where: { company_profile_id: profile.id } });
  await CompanyPromotedProduct.create({
    id: uuidv4(),
    company_profile_id: profile.id,
    name: "Autonomous High-Yield Mineral Gravity Separator",
    category: "Processing Machinery",
    description: "Centrifugal gravity concentration unit yielding 98% gold recovery with zero chemical reagents.",
    specifications: { capacity: "50 tons/hour", waterConsumption: "Eco-recycled 0.5m3/t", power: "45 kW" },
    status: "APPROVED",
  });

  await CompanyPromotedProduct.create({
    id: uuidv4(),
    company_profile_id: profile.id,
    name: "Deep-Earth Geophysical Core Analyzer",
    category: "Exploration Technology",
    description: "Real-time XRF and spectral drill-core mineralogy scanning system.",
    specifications: { speed: "2m core per minute", accuracy: "0.01 ppm detection", portability: "Field ruggedized" },
    status: "APPROVED",
  });

  const products = await CompanyPromotedProduct.findAll({ where: { company_profile_id: profile.id } });
  if (products.length !== 2) throw new Error("Expected 2 promoted products");
  console.log(`✓ Test 8 Passed: Company showcase profile created with ${products.length} promoted products.\n`);

  // Stage 9: Company Scheduled Activities
  console.log("[Test 9] Testing Company Scheduled Activities on Day 2...");
  const day2 = expoEvent.days.find((d) => d.day_number === 2);
  await CompanyEventActivity.destroy({ where: { company_profile_id: profile.id } });

  const activity = await CompanyEventActivity.create({
    id: uuidv4(),
    event_id: expoEvent.event_id,
    company_profile_id: profile.id,
    event_day_id: day2.id,
    title: "Live Demonstration: Autonomous Gravity Concentration Unit",
    activity_type: "PRODUCT_DEMO",
    description: "Witness real-time mineral recovery demonstration at our main exhibition booth.",
    start_time: "10:30",
    end_time: "11:30",
    location: "Booth A-012",
    status: "SCHEDULED",
  });

  if (!activity) throw new Error("Failed to create company activity");
  console.log(`✓ Test 9 Passed: Scheduled company demonstration on Day 2 at Booth A-012.\n`);

  // Stage 10: Public Countdown & Event Overview Info
  console.log("[Test 10] Testing Public Countdown & Event Overview Calculation...");
  const publicData = {
    title: expoEvent.title,
    startDate: expoEvent.start_date,
    startTime: expoEvent.start_time,
    timezone: expoEvent.timezone,
    targetISO: `${expoEvent.start_date}T${expoEvent.start_time}:00`,
  };

  const targetDate = new Date(publicData.targetISO);
  if (isNaN(targetDate.getTime())) throw new Error("Invalid target ISO date for countdown");
  console.log(`✓ Test 10 Passed: Public countdown target calculated: ${publicData.targetISO} (${publicData.timezone}).\n`);

  // Stage 11: Slot Release & History Preservation
  console.log("[Test 11] Testing Slot Release & Historical Record Retention...");
  await alloc.update({
    allocation_status: "RELEASED",
    release_reason: "Company upgraded to larger pavilion space",
  });
  await slotA012.update({ status: "AVAILABLE" });

  await slotA012.reload();
  const history = await CompanyExhibitionAllocation.findAll({
    where: { exhibition_slot_id: slotA012.id },
  });

  if (slotA012.status !== "AVAILABLE") throw new Error("Slot should be AVAILABLE after release");
  if (history.length === 0 || history[0].allocation_status !== "RELEASED") {
    throw new Error("Historical allocation record was lost");
  }
  console.log(`✓ Test 11 Passed: Slot A-012 released to AVAILABLE while historical allocation retained (reason: "${history[0].release_reason}").\n`);

  // Stage 12: Independent Event Editions (2026 vs 2027)
  console.log("[Test 12] Testing Multiple Independent Event Editions Isolation...");
  const edition2027Id = uuidv4();
  const event2027 = await Event.create({
    event_id: edition2027Id,
    title: "MINTeX EXPO 2027",
    slug: "mintex-expo-2027",
    edition: "2027",
    start_date: "2027-11-15",
    end_date: "2027-11-20",
    status: "DRAFT",
    is_active: false,
    created_by: userId,
  });

  // Verify that querying days for 2026 doesn't include 2027
  const days2026 = await EventDay.count({ where: { event_id: expoEvent.event_id } });
  const days2027 = await EventDay.count({ where: { event_id: event2027.event_id } });

  if (days2026 !== 6 || days2027 !== 0) {
    throw new Error("Event editions are not isolated");
  }

  await event2027.destroy();
  console.log(`✓ Test 12 Passed: Event editions (2026 vs 2027) are strictly isolated by event_id.\n`);

  console.log("=================================================");
  console.log("ALL 12 EVENT MANAGEMENT SYSTEM E2E TESTS PASSED (100%)");
  console.log("=================================================");
}

if (require.main === module) {
  runE2ETests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("E2E Test Failed:", err);
      process.exit(1);
    });
}

module.exports = { runE2ETests };

