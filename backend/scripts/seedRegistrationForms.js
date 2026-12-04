"use strict";

/**
 * Starter registration forms + published cards for /register:
 *   - Visitor       (card slug: visitor-pass)
 *   - Exhibitor     (card slug: exhibitor-registration) – includes the Booth picker
 *   - Sponsor       (card slug: sponsor-registration)   – form category "Sponsorship"
 *
 * The slugs match the links already used on the public site.
 * Safe to re-run: anything whose slug already exists is left untouched.
 * Admins can edit everything afterwards in Registrations › Forms / Cards.
 *
 *   npm run seed:registration-forms
 *   npm run seed:registration-forms:undo   (removes only what this script added, and only if nobody registered yet)
 */

require("dotenv").config();
const { sequelize, RegistrationForm, RegistrationFormVersion, RegistrationCard, Registration } = require("../models");

const COUNTRIES = ["Ethiopia", "Kenya", "Djibouti", "Somalia", "Sudan", "South Sudan", "Eritrea", "Tanzania", "Uganda",
  "South Africa", "Egypt", "Nigeria", "Ghana", "China", "India", "Turkey", "United Arab Emirates", "Saudi Arabia",
  "United Kingdom", "Germany", "Canada", "Australia", "United States", "Other"].map((c) => ({ label: c, value: c }));

const SECTORS = ["Mining & Resources", "Exploration & Geology", "Drilling", "Equipment & Machinery", "Processing & Refining",
  "Energy & Power", "Gemstones & Jewellery", "Logistics", "Finance & Investment", "Consulting & Services",
  "Government & Regulator", "Academia & Research", "Other"].map((c) => ({ label: c, value: c }));

const INTERESTS = ["Gold & precious metals", "Industrial minerals", "Gemstones", "Exploration", "Mining equipment",
  "Investment opportunities", "ESG & community", "Artisanal & small-scale mining", "Technology & innovation"]
  .map((c) => ({ label: c, value: c }));

const half = (f) => ({ width: "1/2", ...f });
const consent = (label) => ({
  id: "sec_confirm",
  title: "Confirm",
  fields: [{ key: "terms_consent", label, type: "consent", required: true }],
});
const contactSection = (description) => ({
  id: "sec_contact",
  title: "Contact person",
  description,
  fields: [
    half({ key: "full_name", label: "Full name", type: "text", required: true, placeholder: "e.g. Hana Tesfaye" }),
    half({ key: "job_title", label: "Job title", type: "text", required: true, placeholder: "e.g. Marketing Manager" }),
    half({ key: "email", label: "Email", type: "email", required: true }),
    half({ key: "phone", label: "Phone", type: "phone", required: true }),
  ],
});
const companySection = (description) => ({
  id: "sec_company",
  title: "Company",
  description,
  fields: [
    half({ key: "company_name", label: "Company name", type: "text", required: true }),
    half({ key: "business_sector", label: "Business sector", type: "select", required: true, options: SECTORS }),
    half({ key: "website", label: "Website", type: "text", required: false, placeholder: "https://" }),
    half({ key: "country", label: "Country", type: "select", required: true, options: COUNTRIES }),
  ],
});

const SETS = [
  {
    form: {
      id: "c0de7000-0000-4000-8000-f00000000001",
      title: "Visitor Registration",
      slug: "visitor-registration",
      category: "Visitor",
      description: "Free visitor pass for the expo floor and open sessions.",
    },
    versionId: "c0de7000-0000-4000-8000-f00000000002",
    card: {
      id: "c0de7000-0000-4000-8000-f00000000003",
      title: "Visitor",
      slug: "visitor-pass",
      short_description: "Walk the expo floor, attend open sessions and meet exhibitors.",
      detailed_description: "Takes about 2 minutes. Your visitor badge is linked to the email you enter.",
      icon: "User",
      badge_text: "Free",
      display_order: 1,
    },
    schema: {
      sections: [
        {
          id: "sec_about",
          title: "About you",
          description: "We print your name and organisation on your badge.",
          fields: [
            half({ key: "full_name", label: "Full name", type: "text", required: true, placeholder: "e.g. Hana Tesfaye" }),
            half({ key: "email", label: "Email", type: "email", required: true }),
            half({ key: "phone", label: "Phone", type: "phone", required: true }),
            half({ key: "country", label: "Country", type: "select", required: true, options: COUNTRIES }),
            half({ key: "organization", label: "Organisation", type: "text", required: false, placeholder: "Optional" }),
            half({ key: "job_title", label: "Job title", type: "text", required: false, placeholder: "Optional" }),
          ],
        },
        {
          id: "sec_visit",
          title: "Your visit",
          description: "Helps us plan sessions and B2B matchmaking.",
          fields: [
            { key: "visitor_type", label: "I am attending as", type: "radio", required: true, options: [
              { label: "Industry professional", value: "Professional" },
              { label: "Investor", value: "Investor" },
              { label: "Government", value: "Government" },
              { label: "Student / academic", value: "Student" },
              { label: "Media", value: "Media" },
              { label: "Other", value: "Other" },
            ] },
            { key: "interests", label: "Interests", type: "checkboxes", required: false, options: INTERESTS },
          ],
        },
        consent("I confirm my details are correct and agree to the event terms and privacy notice."),
      ],
      fields: [],
    },
  },
  {
    form: {
      id: "c0de7000-0000-4000-8000-f00000000011",
      title: "Exhibitor Registration",
      slug: "exhibitor-registration-form",
      category: "Exhibitor",
      description: "Company details, booth choice and documents for exhibitors.",
    },
    versionId: "c0de7000-0000-4000-8000-f00000000012",
    card: {
      id: "c0de7000-0000-4000-8000-f00000000013",
      title: "Exhibitor",
      slug: "exhibitor-registration",
      short_description: "Choose a booth and showcase your company to thousands of visitors.",
      detailed_description: "Takes about 6 minutes. Have your trade licence ready. We review every exhibitor registration within 3 working days.",
      icon: "Building2",
      badge_text: "Booths",
      display_order: 2,
    },
    schema: {
      sections: [
        {
          ...companySection("Shown on your public exhibitor profile."),
          fields: [
            ...companySection().fields,
            { key: "company_description", label: "About your company", type: "textarea", required: false,
              placeholder: "What you do, and what visitors will see at your booth (2–3 sentences)." },
          ],
        },
        contactSection("The person we contact about your booth and invoice."),
        {
          id: "sec_booth",
          title: "Your booth",
          fields: [{ key: "booth", label: "Booth", type: "booth", required: true,
            help_text: "Only available booths are shown. Your booth is held when you submit and confirmed when your registration is approved." }],
        },
        {
          id: "sec_documents",
          title: "Documents",
          description: "PDF, Word or images.",
          fields: [
            { key: "trade_licence", label: "Trade licence", type: "document", required: true },
            { key: "company_logo", label: "Company logo", type: "image", required: false, help_text: "Used on your exhibitor profile. Square logos work best." },
          ],
        },
        consent("I confirm the details are correct and agree to the exhibitor terms and privacy notice."),
      ],
      fields: [],
    },
  },
  {
    form: {
      id: "c0de7000-0000-4000-8000-f00000000021",
      title: "Sponsorship Application",
      slug: "sponsorship-application",
      category: "Sponsorship",
      description: "Application for sponsorship and partnership packages.",
    },
    versionId: "c0de7000-0000-4000-8000-f00000000022",
    card: {
      id: "c0de7000-0000-4000-8000-f00000000023",
      title: "Sponsor",
      slug: "sponsor-registration",
      short_description: "Partner packages with stage, branding and booth benefits.",
      detailed_description: "Takes about 5 minutes. Our partnerships team contacts you within 2 working days.",
      icon: "Award",
      badge_text: "Packages",
      display_order: 3,
    },
    schema: {
      sections: [
        companySection("As it should appear on sponsor materials."),
        contactSection("The person we send the partnership agreement to."),
        {
          id: "sec_goals",
          title: "Your goals",
          fields: [
            { key: "sponsorship_goals", label: "What do you want to achieve as a sponsor?", type: "textarea", required: false,
              placeholder: "e.g. meet investors, launch a product, brand visibility" },
            { key: "brand_logo", label: "Logo (vector preferred)", type: "document", required: false },
          ],
        },
        consent("I confirm the details are correct and agree to the sponsorship terms and privacy notice."),
      ],
      fields: [],
    },
  },
];

async function apply() {
  const t = await sequelize.transaction();
  const added = [];
  try {
    for (const s of SETS) {
      const cardExists = await RegistrationCard.findOne({ where: { slug: s.card.slug }, paranoid: false, transaction: t });
      if (cardExists) {
        console.log(`- ${s.card.title}: card "${s.card.slug}" already exists, left as it is.`);
        continue;
      }
      let form = await RegistrationForm.findOne({ where: { slug: s.form.slug }, paranoid: false, transaction: t });
      if (!form) {
        form = await RegistrationForm.create({ ...s.form, status: "ACTIVE" }, { transaction: t });
        await RegistrationFormVersion.create(
          { id: s.versionId, form_id: form.id, version_number: 1, schema_definition: s.schema, is_active: true, published_at: new Date(),
            changelog: "Starter form" },
          { transaction: t }
        );
        await form.update({ current_version_id: s.versionId }, { transaction: t });
      }
      await RegistrationCard.create({ ...s.card, form_id: form.id, status: "PUBLISHED" }, { transaction: t });
      added.push(s.card.title);
    }
    await t.commit();
    console.log(added.length ? `Added and published: ${added.join(", ")}.` : "Nothing to add.");
  } catch (e) {
    await t.rollback();
    throw e;
  }
}

async function undo() {
  const t = await sequelize.transaction();
  try {
    for (const s of SETS) {
      const used = await Registration.count({ where: { registration_card_id: s.card.id }, transaction: t });
      if (used > 0) {
        console.log(`- ${s.card.title}: ${used} registration(s) exist, kept.`);
        continue;
      }
      await RegistrationCard.destroy({ where: { id: s.card.id }, force: true, transaction: t });
      await RegistrationForm.update({ current_version_id: null }, { where: { id: s.form.id }, transaction: t });
      await RegistrationFormVersion.destroy({ where: { id: s.versionId }, force: true, transaction: t });
      await RegistrationForm.destroy({ where: { id: s.form.id }, force: true, transaction: t });
      console.log(`- ${s.card.title}: removed.`);
    }
    await t.commit();
  } catch (e) {
    await t.rollback();
    throw e;
  }
}

(process.argv.includes("--undo") ? undo() : apply())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
