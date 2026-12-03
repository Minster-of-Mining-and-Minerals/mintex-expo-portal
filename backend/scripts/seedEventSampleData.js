"use strict";

/**
 * Sample data for the public Event page (/event) and Speakers page (/speakers).
 *
 *   npm run seed:event-sample        add the sample data (skipped if it is already there)
 *   npm run seed:event-sample:undo   remove it again
 *
 * Adds one PUBLISHED event (MINTEX Expo 2026, 21–26 Dec 2026) with 6 days, 4 venues,
 * 6 programme categories, 18 sessions, 10 speakers and 6 exhibitors with booths.
 * Every row uses a fixed id from this file, so undo deletes only these rows.
 * People and companies are fictional. Not run by `npm run seed`: it is for local/demo use.
 *
 * Speaker photos are Unsplash stock portraits (scripts/assets/event-sample/, see README there),
 * copied to uploads/attachments/ like an upload. The people pictured are not the people named.
 * Running the script again adds photos to sample speakers that have none (or still have the
 * earlier drawn picture); a photo an admin uploaded is never replaced.
 *
 * Exhibitors need an approved registration, so this also adds a hidden (DRAFT) sample
 * registration form and card plus 6 approved registrations (references SAMPLE-EXH-01…06).
 */

const fs = require("fs");
const path = require("path");
const { Op } = require("sequelize");
const db = require("../models");

const {
  sequelize,
  Event,
  EventDay,
  EventVenue,
  ProgramCategory,
  EventProgram,
  ProgramSpeaker,
  Speaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  Registration,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationCard,
} = db;

/** Fixed ids: 5e0e0000-0000-4000-8000-<group><n> */
const GROUP = {
  event: "01", day: "02", venue: "03", category: "04", program: "05", speaker: "06",
  programSpeaker: "07", area: "08", slot: "09", form: "10", version: "11", card: "12",
  registration: "13", profile: "14", allocation: "15", attachment: "16",
};
const id = (group, n = 1) => `5e0e0000-0000-4000-8000-${GROUP[group]}${String(n).padStart(10, "0")}`;
const EVENT_ID = id("event");

// ---------------------------------------------------------------- data

const DAYS = [
  ["2026-12-21", "Opening & ministerial keynote", "Policy and investment"],
  ["2026-12-22", "Investment forum", "Project finance and partnerships"],
  ["2026-12-23", "B2B matchmaking", "Buyers, suppliers and investors"],
  ["2026-12-24", "Technology day", "Digital mining and equipment"],
  ["2026-12-25", "Policy roundtables", "Licensing, ESG and communities"],
  ["2026-12-26", "Public day & closing", "Open exhibition and awards"],
];

const VENUES = [
  ["Main Hall", "MAIN", "Ground floor", 2500],
  ["Conference Room A", "CONF-A", "First floor", 400],
  ["Conference Room B", "CONF-B", "First floor", 250],
  ["Exhibition Hall", "EXPO", "Ground floor", 3000],
];

// name, slug, colour (dark enough for white text)
const CATEGORIES = [
  ["Ceremony", "sample-ceremony", "#073A55"],
  ["Keynote", "sample-keynote", "#6B500A"],
  ["Panel discussion", "sample-panel", "#1E40AF"],
  ["B2B meetings", "sample-b2b", "#047857"],
  ["Technical session", "sample-technical", "#6D28D9"],
  ["Exhibition", "sample-exhibition", "#475569"],
];

// name, job title, organisation, country, category, featured, expertise, biography
const SPEAKERS = [
  ["Dr. Hana Girma", "Director of Geological Surveys", "Highland Geoscience Institute", "Ethiopia", "Keynote Speaker", true,
    ["Exploration", "Geological data", "Mineral mapping"],
    "Leads national-scale geological mapping programmes and has spent twenty years building open geoscience data for investors and researchers."],
  ["Daniel Mekonnen", "Chief Executive Officer", "Rift Valley Gold Ltd", "Ethiopia", "Keynote Speaker", true,
    ["Gold mining", "Project finance", "Operations"],
    "Built one of the region's largest mid-tier gold operations and speaks on financing mines from discovery to first pour."],
  ["Prof. Amina Okafor", "Professor of Mineral Economics", "Coastal University School of Mines", "Nigeria", "Keynote Speaker", true,
    ["Critical minerals", "Markets", "Policy"],
    "Researches critical-mineral supply chains and advises governments across Africa on resource policy and value addition."],
  ["Samuel Tesfaye", "Head of Mining Investment", "Horn Capital Partners", "Ethiopia", "Panelist", false,
    ["Investment", "Partnerships"],
    "Structures joint ventures between international investors and local licence holders."],
  ["Grace Wanjiru", "Head of Sustainability", "Savanna Minerals", "Kenya", "Panelist", false,
    ["ESG", "Communities", "Water stewardship"],
    "Runs community-benefit and environmental programmes across three operating mines."],
  ["Michael Brandt", "Managing Partner", "Brandt & Asfaw Mining Law", "Germany", "Panelist", false,
    ["Mining law", "Licensing", "Fiscal regime"],
    "Advises on licensing, fiscal terms and dispute resolution for mining projects in East Africa."],
  ["Liya Haile", "Technology Lead", "OreSense Analytics", "Ethiopia", "Panelist", false,
    ["Digital mining", "Remote sensing", "AI"],
    "Builds remote-sensing and machine-learning tools that shorten early-stage exploration."],
  ["Kwame Mensah", "Senior Mining Analyst", "Gold Coast Research", "Ghana", "Moderator", false,
    ["Markets", "Critical minerals"],
    "Covers African mining equities and commodity markets and moderates investor panels."],
  ["Sara Alemu", "Programme Director", "Artisanal Mining Alliance", "Ethiopia", "Moderator", false,
    ["Artisanal mining", "Formalisation", "Supply chains"],
    "Works with artisanal and small-scale miners on formalisation, safety and fair market access."],
  ["Robert Clarke", "Chief Engineer", "Northfield Mining Equipment", "Canada", "Industry Expert", false,
    ["Equipment", "Mine safety", "Automation"],
    "Designs autonomous drilling and haulage systems and leads equipment safety training."],
];

// day, start, end, title, category index, venue index, description, [speaker index, role][]
const PROGRAMS = [
  [1, "09:00", "10:30", "Official opening & ministerial keynote", 0, 0, "Opening of MINTEX Expo 2026 with welcome addresses and the ministerial keynote.", [[0, "Keynote Speaker"]]],
  [1, "11:00", "12:30", "Ethiopia's mineral potential: the investor briefing", 1, 0, "An overview of geological data, licensing rounds and priority minerals.", [[0, "Keynote Speaker"], [7, "Moderator"]]],
  [1, "14:00", "17:00", "Exhibition walk-through", 5, 3, "Guided tour of the exhibition floor for delegations and media.", []],
  [2, "09:30", "10:30", "Investing in Ethiopia's mining sector", 1, 0, "From exploration to production: what investors need to know.", [[1, "Keynote Speaker"]]],
  [2, "11:00", "12:30", "Financing mid-tier mines", 2, 1, "Lenders, investors and operators on closing the financing gap.", [[3, "Panelist"], [1, "Panelist"], [7, "Moderator"]]],
  [2, "14:00", "15:30", "Critical minerals and the energy transition", 1, 0, "Lithium, tantalum and rare earths in global supply chains.", [[2, "Keynote Speaker"]]],
  [3, "09:00", "12:00", "B2B matchmaking: buyers and suppliers", 3, 1, "Pre-booked meetings between buyers, suppliers and licence holders.", [[3, "Presenter"]]],
  [3, "10:00", "11:00", "How to work with local partners", 2, 2, "Joint ventures, local content and building lasting partnerships.", [[3, "Panelist"], [5, "Panelist"], [8, "Moderator"]]],
  [3, "14:00", "17:00", "Investor meetings", 3, 1, "One-to-one meetings with project owners.", []],
  [4, "09:30", "10:30", "Digital mining and exploration data", 4, 2, "Remote sensing, AI and open data that cut exploration time.", [[6, "Presenter"]]],
  [4, "11:00", "12:30", "Autonomous drilling: live demonstration", 4, 3, "Live demonstration of autonomous drilling equipment on the exhibition floor.", [[9, "Presenter"]]],
  [4, "14:00", "15:30", "Mine safety and automation", 2, 1, "Engineers and operators on safer, more automated mines.", [[9, "Panelist"], [6, "Panelist"], [7, "Moderator"]]],
  [5, "09:30", "11:00", "Roundtable: licensing and the fiscal regime", 2, 0, "Regulators, lawyers and investors on licences, royalties and tax.", [[5, "Panelist"], [3, "Panelist"], [8, "Moderator"]]],
  [5, "11:30", "13:00", "Responsible mining and local communities", 2, 0, "Community benefit, water stewardship and land restoration.", [[4, "Panelist"], [2, "Panelist"], [8, "Moderator"]]],
  [5, "14:30", "16:00", "Formalising artisanal and small-scale mining", 2, 1, "Safety, fair markets and traceable supply chains for small-scale miners.", [[8, "Presenter"], [4, "Panelist"]]],
  [6, "10:00", "16:00", "Public exhibition day", 5, 3, "The exhibition is open to the public all day.", []],
  [6, "14:00", "15:00", "Women in mining forum", 2, 2, "Leaders share careers, challenges and how to open the sector to more women.", [[4, "Panelist"], [6, "Panelist"], [2, "Moderator"]]],
  [6, "16:00", "17:30", "Awards & closing ceremony", 0, 0, "MINTEX awards and the official close of the expo.", [[1, "Keynote Speaker"]]],
];

// area name, code
const AREAS = [
  ["Main Exhibition Pavilion", "MAIN-HALL"],
  ["Technology & Innovation Zone", "TECH-ZONE"],
];

// company, category, country, featured, area index, booth, description
const EXHIBITORS = [
  ["Rift Valley Gold Ltd", "Gold mining", "Ethiopia", true, 0, "A-01", "Mid-tier gold producer showcasing its exploration pipeline and partnership opportunities."],
  ["Northfield Mining Equipment", "Equipment & machinery", "Canada", true, 0, "A-02", "Autonomous drilling rigs, haul trucks and service support for African mines."],
  ["OreSense Analytics", "Technology", "Ethiopia", false, 1, "T-01", "Remote-sensing and AI tools for faster, cheaper exploration."],
  ["Savanna Minerals", "Industrial minerals", "Kenya", false, 0, "A-03", "Producer of industrial minerals with a focus on responsible operations."],
  ["Horn Capital Partners", "Finance & investment", "Ethiopia", false, 0, "A-04", "Investment advisory and project finance for mining projects."],
  ["Blue Nile Assay Laboratories", "Laboratory services", "Ethiopia", false, 1, "T-02", "Accredited sample preparation, assay and geochemical testing."],
];

/** Booths nobody has taken yet, so exhibitors can select one: [area index, code, size, type, price ETB] */
const OPEN_BOOTHS = [
  [0, "A-05", "3m x 3m", "Standard Booth", 45000],
  [0, "A-06", "3m x 3m", "Standard Booth", 45000],
  [0, "A-07", "6m x 3m", "Premium Booth", 90000],
  [0, "A-08", "6m x 3m", "Premium Booth", 90000],
  [0, "A-09", "6m x 6m", "Large Space", 160000],
  [0, "A-10", "3m x 3m", "Standard Booth", 45000],
  [1, "T-03", "4m x 4m", "Premium Booth", 60000],
  [1, "T-04", "4m x 4m", "Premium Booth", 60000],
  [1, "T-05", "2m x 2m", "Standard Booth", 15000],
  [1, "T-06", "2m x 2m", "Standard Booth", 15000],
];

const ASSET_DIR = path.join(__dirname, "assets", "event-sample");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "attachments");
const nn = (i) => String(i + 1).padStart(2, "0");
const photoFile = (i) => `sample-speaker-${nn(i)}.jpg`;
/** The drawn pictures an earlier version of this script used. */
const oldDrawingFile = (i) => `sample-speaker-${nn(i)}.png`;
const photoPath = (i) => `uploads/attachments/${photoFile(i)}`;

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ---------------------------------------------------------------- apply

async function apply() {
  if (await Event.findByPk(EVENT_ID)) {
    console.log("Sample event data is already there.");
    await addSpeakerPhotos();
    await addOpenBooths();
    return;
  }

  // Events need a creator: the seeded admin, otherwise the oldest user
  const creator =
    (await db.User.findOne({ where: { email: "admin@gmail.com" } })) ||
    (await db.User.findOne({ order: [["created_at", "ASC"]] }));
  if (!creator) throw new Error("No user found. Run `npm run seed` first so the admin user exists.");

  await sequelize.transaction(async (transaction) => {
    const t = { transaction };

    await Event.create(
      {
        event_id: EVENT_ID,
        created_by: creator.user_id,
        title: "MINTEX Expo 2026",
        slug: "mintex-expo-2026-sample",
        edition: "2026",
        short_description:
          "East Africa's mining and technology summit, bringing together global investors, government ministers and mineral innovators in Addis Ababa.",
        description: "Six days of keynotes, panels, B2B meetings, technology demonstrations and exhibition.",
        venue: "Millennium Hall, Addis Ababa",
        location: "Addis Ababa, Ethiopia",
        address: "Bole Sub-City",
        organizer: "Ministry of Mines",
        start_date: DAYS[0][0],
        end_date: DAYS[DAYS.length - 1][0],
        start_time: "09:00",
        end_time: "18:00",
        timezone: "Africa/Addis_Ababa",
        status: "PUBLISHED",
        is_company_registration_open: true,
        is_sponsorship_open: true,
        is_visitor_registration_open: true,
      },
      t
    );

    await EventDay.bulkCreate(
      DAYS.map(([date, title, theme], i) => ({
        id: id("day", i + 1), event_id: EVENT_ID, day_number: i + 1, date, title, theme, is_active: true,
      })),
      t
    );

    await EventVenue.bulkCreate(
      VENUES.map(([name, code, floor, capacity], i) => ({
        id: id("venue", i + 1), event_id: EVENT_ID, name, code, floor, capacity, is_active: true,
      })),
      t
    );

    await ProgramCategory.bulkCreate(
      CATEGORIES.map(([name, slug, color_code], i) => ({
        id: id("category", i + 1), name, slug, color_code, display_order: i + 1, is_active: true,
      })),
      t
    );

    await Speaker.bulkCreate(
      SPEAKERS.map(([name, job_title, organization, country, category, is_featured, expertise_areas, biography], i) => ({
        id: id("speaker", i + 1),
        name,
        slug: `sample-${slugify(name)}`,
        job_title,
        organization,
        country,
        category,
        is_featured,
        expertise_areas,
        biography,
        display_order: i + 1,
        status: "ACTIVE",
      })),
      t
    );

    await EventProgram.bulkCreate(
      PROGRAMS.map(([day, start_time, end_time, title, cat, venue, short_description], i) => ({
        id: id("program", i + 1),
        event_id: EVENT_ID,
        event_day_id: id("day", day),
        category_id: id("category", cat + 1),
        venue_id: id("venue", venue + 1),
        title,
        short_description,
        start_time,
        end_time,
        display_order: i + 1,
        publication_status: "PUBLISHED",
      })),
      t
    );

    let link = 0;
    await ProgramSpeaker.bulkCreate(
      PROGRAMS.flatMap(([, , , , , , , speakers], i) =>
        speakers.map(([spk, role], order) => ({
          id: id("programSpeaker", ++link),
          program_id: id("program", i + 1),
          speaker_id: id("speaker", spk + 1),
          role,
          display_order: order + 1,
        }))
      ),
      t
    );

    // Exhibition floor: areas and the booths the sample exhibitors occupy
    await ExhibitionArea.bulkCreate(
      AREAS.map(([name, code], i) => ({
        id: id("area", i + 1), event_id: EVENT_ID, name, code, floor: "Ground floor", capacity: 50, display_order: i + 1, status: "ACTIVE",
      })),
      t
    );
    await ExhibitionSlot.bulkCreate(
      EXHIBITORS.map(([, , , , area, booth], i) => ({
        id: id("slot", i + 1),
        event_id: EVENT_ID,
        exhibition_area_id: id("area", area + 1),
        slot_code: booth,
        slot_name: `Booth ${booth}`,
        status: "ALLOCATED",
        grid_x: i % 4,
        grid_y: Math.floor(i / 4),
      })),
      t
    );

    // Hidden registration form and card the sample exhibitors registered through
    await RegistrationForm.create(
      { id: id("form"), title: "Sample exhibitor registration", slug: "sample-exhibitor-registration", category: "Exhibitor", status: "DRAFT" },
      t
    );
    await RegistrationFormVersion.create(
      { id: id("version"), form_id: id("form"), version_number: 1, schema_definition: { sections: [], fields: [] }, is_active: true },
      t
    );
    await RegistrationForm.update({ current_version_id: id("version") }, { where: { id: id("form") }, transaction });
    await RegistrationCard.create(
      {
        id: id("card"),
        title: "Sample exhibitor registration",
        slug: "sample-exhibitor-registration",
        form_id: id("form"),
        assigned_form_version_id: id("version"),
        status: "DRAFT",
      },
      t
    );

    await Registration.bulkCreate(
      EXHIBITORS.map(([company], i) => ({
        id: id("registration", i + 1),
        reference_number: `SAMPLE-EXH-${String(i + 1).padStart(2, "0")}`,
        registration_card_id: id("card"),
        form_id: id("form"),
        form_version_id: id("version"),
        version_number: 1,
        status: "APPROVED",
        applicant_name: "Sample applicant",
        applicant_company: company,
      })),
      t
    );

    await CompanyExhibitionProfile.bulkCreate(
      EXHIBITORS.map(([company_name, business_category, country, is_featured, , , description], i) => ({
        id: id("profile", i + 1),
        event_id: EVENT_ID,
        registration_id: id("registration", i + 1),
        company_name,
        slug: `sample-${slugify(company_name)}`,
        description,
        business_category,
        country,
        is_featured,
        publication_status: "APPROVED",
      })),
      t
    );

    await CompanyExhibitionAllocation.bulkCreate(
      EXHIBITORS.map(([company_name], i) => ({
        id: id("allocation", i + 1),
        event_id: EVENT_ID,
        registration_id: id("registration", i + 1),
        exhibition_slot_id: id("slot", i + 1),
        company_name,
        allocation_status: "ALLOCATED",
      })),
      t
    );
  });

  await addSpeakerPhotos();
  await addOpenBooths();
  console.log(
    `Added sample event "MINTEX Expo 2026": ${DAYS.length} days, ${PROGRAMS.length} sessions, ` +
      `${SPEAKERS.length} speakers, ${EXHIBITORS.length} exhibitors.`
  );
}

/** Adds the open (AVAILABLE) sample booths if they are missing. Never changes a booth that exists. */
async function addOpenBooths() {
  let added = 0;
  for (let i = 0; i < OPEN_BOOTHS.length; i++) {
    const [area, code, dimensions, slotType, price] = OPEN_BOOTHS[i];
    const [, created] = await ExhibitionSlot.findOrCreate({
      where: { id: id("slot", EXHIBITORS.length + i + 1) },
      defaults: {
        event_id: EVENT_ID,
        exhibition_area_id: id("area", area + 1),
        slot_code: code,
        slot_name: `Booth ${code}`,
        dimensions,
        slot_type: slotType,
        price,
        currency: "ETB",
        status: "AVAILABLE",
      },
    });
    if (created) added++;
  }
  console.log(`Open booths: ${added} added.`);
}

/** Copies the photos into uploads and sets them on sample speakers without one. */
async function addSpeakerPhotos() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let set = 0;
  for (let i = 0; i < SPEAKERS.length; i++) {
    const target = path.join(UPLOAD_DIR, photoFile(i));
    if (!fs.existsSync(target)) fs.copyFileSync(path.join(ASSET_DIR, `speaker-${nn(i)}.jpg`), target);
    await sequelize.query(
      `INSERT INTO attachments (attachment_id, file_name, file_path, created_at)
       VALUES (:id, :name, :path, NOW())
       ON CONFLICT (attachment_id) DO UPDATE SET file_name = EXCLUDED.file_name, file_path = EXCLUDED.file_path`,
      { replacements: { id: id("attachment", i + 1), name: photoFile(i), path: photoPath(i) } }
    );
    const oldDrawing = `uploads/attachments/${oldDrawingFile(i)}`;
    const [count] = await Speaker.update(
      { photo_url: photoPath(i) },
      { where: { id: id("speaker", i + 1), [Op.or]: [{ photo_url: null }, { photo_url: "" }, { photo_url: oldDrawing }] } }
    );
    fs.rmSync(path.join(UPLOAD_DIR, oldDrawingFile(i)), { force: true });
    set += count;
  }
  console.log(`Speaker photos: ${set} set (sample speakers with an uploaded photo were left as they are).`);
}

// ---------------------------------------------------------------- undo

const ids = (group, count) => Array.from({ length: count }, (_, i) => id(group, i + 1));

async function undo() {
  const links = PROGRAMS.reduce((n, p) => n + p[7].length, 0);
  await sequelize.transaction(async (transaction) => {
    const del = (Model, group, count) => Model.destroy({ where: { id: ids(group, count) }, transaction, force: true });
    await del(CompanyExhibitionAllocation, "allocation", EXHIBITORS.length);
    await del(CompanyExhibitionProfile, "profile", EXHIBITORS.length);
    await del(Registration, "registration", EXHIBITORS.length);
    await del(RegistrationCard, "card", 1);
    await RegistrationForm.update({ current_version_id: null }, { where: { id: id("form") }, transaction });
    await del(RegistrationFormVersion, "version", 1);
    await del(RegistrationForm, "form", 1);
    await Registration.update(
      { requested_slot_id: null },
      { where: { requested_slot_id: ids("slot", EXHIBITORS.length + OPEN_BOOTHS.length) }, transaction }
    );
    await del(ExhibitionSlot, "slot", EXHIBITORS.length + OPEN_BOOTHS.length);
    await del(ExhibitionArea, "area", AREAS.length);
    await del(ProgramSpeaker, "programSpeaker", links);
    await del(EventProgram, "program", PROGRAMS.length);
    await del(Speaker, "speaker", SPEAKERS.length);
    await del(ProgramCategory, "category", CATEGORIES.length);
    await del(EventVenue, "venue", VENUES.length);
    await del(EventDay, "day", DAYS.length);
    await Event.destroy({ where: { event_id: EVENT_ID }, transaction, force: true });
    await sequelize.query("DELETE FROM attachments WHERE attachment_id IN (:ids)", {
      replacements: { ids: ids("attachment", SPEAKERS.length) },
      transaction,
    });
  });
  for (let i = 0; i < SPEAKERS.length; i++) {
    fs.rmSync(path.join(UPLOAD_DIR, photoFile(i)), { force: true });
    fs.rmSync(path.join(UPLOAD_DIR, oldDrawingFile(i)), { force: true });
  }
  console.log("Removed the sample event data.");
}

if (require.main === module) {
  (process.argv.includes("--undo") ? undo() : apply())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Sample event data failed:", err);
      process.exit(1);
    });
}

module.exports = { apply, undo };
