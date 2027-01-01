"use strict";

/**
 * Sample companies with logos for the home page "Exhibitors" and "Sponsors" sections.
 *
 *   npm run seed:sample-companies                 add them to the current published event
 *   npm run seed:sample-companies -- --event=<id> add them to a specific event
 *   npm run seed:sample-companies:undo            remove exactly these companies again
 *
 * Adds 6 exhibitors and 8 sponsors (1 Platinum, 2 Gold, 3 Silver, 2 Bronze). The companies are
 * FICTIONAL and the logos were drawn for this demo: remove them (undo) before real companies are
 * shown. It does NOT create an event, speakers, sessions or booths, and changes nothing that exists.
 *
 * Each company gets an approved registration (through a hidden DRAFT form + card, so they do not
 * appear under the real registration cards) and an approved showcase profile with its logo.
 * Sponsors are linked to the existing sponsorship levels by slug (platinum / gold / silver / bronze);
 * a sponsor whose level does not exist is skipped.
 *
 * Logos are copied from scripts/assets/sample-companies/ to uploads/sample-companies/.
 * Every row uses a fixed id from this file, so undo deletes only these rows.
 * Safe to re-run: a company that is already there is left untouched.
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const db = require("../models");

const {
  sequelize,
  Event,
  Registration,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationCard,
  CompanyExhibitionProfile,
  SponsorshipLevel,
} = db;

/** Fixed ids: c0de9100-0000-4000-8000-<group><n> */
const GROUP = { form: "01", version: "02", card: "03", registration: "04", profile: "05" };
const id = (group, n = 1) => `c0de9100-0000-4000-8000-${GROUP[group]}${String(n).padStart(10, "0")}`;

const ASSET_DIR = path.join(__dirname, "assets", "sample-companies");
const UPLOADS = path.join(__dirname, "..", "uploads");
const LOGO_FOLDER = "sample-companies"; // uploads/sample-companies/<slug>.png

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// name, business category, country, featured, description
const EXHIBITORS = [
  ["Rift Valley Gold Ltd", "Gold mining", "Ethiopia", true, "Mid-tier gold producer showcasing its exploration pipeline and partnership opportunities."],
  ["Northfield Mining Equipment", "Equipment & machinery", "Canada", true, "Autonomous drilling rigs, haul trucks and service support for African mines."],
  ["OreSense Analytics", "Technology", "Ethiopia", false, "Remote-sensing and AI tools for faster, cheaper exploration."],
  ["Savanna Minerals", "Industrial minerals", "Kenya", false, "Producer of industrial minerals with a focus on responsible operations."],
  ["Horn Capital Partners", "Finance & investment", "Ethiopia", false, "Investment advisory and project finance for mining projects."],
  ["Blue Nile Assay Laboratories", "Laboratory services", "Ethiopia", false, "Accredited sample preparation, assay and geochemical testing."],
];

// name, level slug, description (listed in the order they show within a level)
const SPONSORS = [
  ["Meridian Resources", "platinum", "Diversified mining and metals group with gold and base-metal projects across East Africa."],
  ["Kestrel Drilling", "gold", "Exploration and production drilling contractor for mining projects."],
  ["Tanaris Energy", "gold", "Off-grid and hybrid power solutions for mine sites."],
  ["Altura Engineering", "silver", "Mine design, plant engineering and project management."],
  ["Basalt Insurance", "silver", "Specialist insurance for mining operations and equipment."],
  ["Ironleaf Steel", "silver", "Steel products and fabrication for mining infrastructure."],
  ["Nile Hydraulics", "bronze", "Hydraulic systems, pumps and servicing for heavy equipment."],
  ["Copperline", "bronze", "Copper cable and electrical supplies for mines."],
];

// One list: exhibitors are 1–6, sponsors 7–14 (used for the fixed ids and reference numbers)
const COMPANIES = [
  ...EXHIBITORS.map(([name, category, country, featured, description]) => ({
    kind: "exhibitor", name, category, country, featured, description,
  })),
  ...SPONSORS.map(([name, level, description]) => ({
    kind: "sponsor", name, level, category: "Sponsor", country: "Ethiopia", featured: false, description,
  })),
].map((c, i) => ({
  ...c,
  n: i + 1,
  slug: `sample-${slugify(c.name)}`,
  reference: `SAMPLE-${c.kind === "sponsor" ? "SPN" : "EXH"}-CO-${String(i + 1).padStart(2, "0")}`,
}));

const NOTE = "Sample company for the home page (fictional). Remove with npm run seed:sample-companies:undo.";

function argValue(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
}

async function findEvent() {
  const wanted = argValue("event");
  if (wanted) {
    const ev = await Event.findByPk(wanted);
    if (!ev) throw new Error(`No event with id ${wanted}.`);
    return ev;
  }
  // Same rule as the public site: the newest PUBLISHED event
  const ev = await Event.findOne({ where: { status: "PUBLISHED" }, order: [["created_at", "DESC"]] });
  if (!ev) throw new Error("No published event found. Publish the event first, or pass --event=<event id>.");
  return ev;
}

function copyLogo(c) {
  const src = path.join(ASSET_DIR, `${c.slug}.png`);
  const dir = path.join(UPLOADS, LOGO_FOLDER);
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, `${c.slug}.png`);
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
  return `uploads/${LOGO_FOLDER}/${c.slug}.png`;
}

async function apply() {
  const event = await findEvent();
  console.log(`Event: ${event.title} (${event.event_id})`);

  const levels = new Map((await SponsorshipLevel.findAll()).map((l) => [l.slug, l]));

  let added = 0;
  await sequelize.transaction(async (transaction) => {
    const t = { transaction };

    // Hidden form + card the sample companies "registered" through
    if (!(await RegistrationForm.findByPk(id("form"), { ...t, paranoid: false }))) {
      await RegistrationForm.create(
        { id: id("form"), title: "Sample companies (demo)", slug: "sample-companies-demo", category: "Exhibitor", status: "DRAFT" },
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
          title: "Sample companies (demo)",
          slug: "sample-companies-demo",
          form_id: id("form"),
          assigned_form_version_id: id("version"),
          status: "DRAFT",
        },
        t
      );
    }

    for (const c of COMPANIES) {
      if (await Registration.findByPk(id("registration", c.n), { ...t, paranoid: false })) {
        console.log(`- ${c.name}: already there, kept.`);
        continue;
      }
      let level = null;
      if (c.kind === "sponsor") {
        level = levels.get(c.level);
        if (!level) {
          console.log(`! ${c.name}: sponsorship level "${c.level}" not found, skipped.`);
          continue;
        }
      }

      await Registration.create(
        {
          id: id("registration", c.n),
          reference_number: c.reference,
          registration_card_id: id("card"),
          form_id: id("form"),
          form_version_id: id("version"),
          version_number: 1,
          status: "APPROVED",
          applicant_name: "Sample applicant",
          applicant_company: c.name,
          notes: NOTE,
          reviewed_at: new Date(),
          // Keeps the listed order within a sponsorship level
          submitted_at: new Date(Date.now() + c.n * 1000),
          ...(level && {
            sponsorship_level_id: level.id,
            required_amount_snapshot: level.amount ?? null,
            currency_snapshot: level.currency || "ETB",
            payment_status: "PAID",
          }),
        },
        t
      );

      await CompanyExhibitionProfile.create(
        {
          id: id("profile", c.n),
          event_id: event.event_id,
          registration_id: id("registration", c.n),
          company_name: c.name,
          slug: c.slug,
          description: c.description,
          business_category: c.category,
          country: c.country,
          is_featured: c.featured,
          logo_url: copyLogo(c),
          publication_status: "APPROVED",
        },
        t
      );

      added++;
      console.log(`+ ${c.kind === "sponsor" ? `${level.name} sponsor` : "Exhibitor"}: ${c.name}`);
    }
  });

  console.log(added ? `Added ${added} sample companies.` : "Nothing to add.");
}

async function undo() {
  const n = COMPANIES.length;
  const ids = (group) => Array.from({ length: n }, (_, i) => id(group, i + 1));
  let removed = 0;
  await sequelize.transaction(async (transaction) => {
    await CompanyExhibitionProfile.destroy({ where: { id: ids("profile") }, transaction, force: true });
    removed = await Registration.destroy({ where: { id: ids("registration") }, transaction, force: true });
    await RegistrationCard.destroy({ where: { id: id("card") }, transaction, force: true });
    await RegistrationForm.update({ current_version_id: null }, { where: { id: id("form") }, transaction });
    await RegistrationFormVersion.destroy({ where: { id: id("version") }, transaction, force: true });
    await RegistrationForm.destroy({ where: { id: id("form") }, transaction, force: true });
  });
  for (const c of COMPANIES) {
    fs.rmSync(path.join(UPLOADS, LOGO_FOLDER, `${c.slug}.png`), { force: true });
  }
  console.log(`Removed ${removed} sample companies.`);
}

if (require.main === module) {
  (process.argv.includes("--undo") ? undo() : apply())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Sample companies failed:", err.message || err);
      process.exit(1);
    });
}

module.exports = { apply, undo };
