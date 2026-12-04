"use strict";

/**
 * Starter sponsorship packages for /sponsor (Platinum, Gold, Silver, Bronze).
 * Names, prices and benefits are PLACEHOLDERS – edit them in the admin (Sponsorship › Levels).
 *
 * Benefits use a shared title + a short value in `description` (e.g. "Delegate passes" / "12"),
 * so the public page can line packages up in its comparison table.
 *
 * Safe to re-run: a level whose slug already exists is left untouched.
 *   npm run seed:sponsorship-levels
 *   npm run seed:sponsorship-levels:undo   (removes only these levels, and only if nobody applied for them)
 */

require("dotenv").config();
const { sequelize, SponsorshipLevel, SponsorshipBenefit, Registration } = require("../models");

const B = (title, description = null) => ({ title, description });

const LEVELS = [
  {
    id: "c0de8000-0000-4000-8000-a00000000001",
    name: "Platinum",
    slug: "platinum",
    description: "Headline partner of the expo. Limited to one company.",
    icon: "Crown",
    color_scheme: "platinum",
    amount: 2500000,
    capacity: 1,
    is_featured: false,
    display_order: 1,
    benefits: [
      B("Logo on main stage backdrop"),
      B("Logo on website and printed guide"),
      B("Speaking slot", "Keynote, 15 min"),
      B("Booth included", "6m × 6m island"),
      B("Delegate passes", "12"),
      B("VIP dinner", "Reserved table"),
      B("Social media", "Dedicated series"),
    ],
  },
  {
    id: "c0de8000-0000-4000-8000-a00000000002",
    name: "Gold",
    slug: "gold",
    description: "High visibility across the stage, website and floor.",
    icon: "Award",
    badge_text: "Most chosen",
    color_scheme: "gold",
    amount: 1500000,
    capacity: 3,
    is_featured: true,
    display_order: 2,
    benefits: [
      B("Logo on main stage backdrop"),
      B("Logo on website and printed guide"),
      B("Speaking slot", "Panel seat"),
      B("Booth included", "6m × 3m premium"),
      B("Delegate passes", "8"),
      B("VIP dinner", "2 seats"),
      B("Social media", "2 posts"),
    ],
  },
  {
    id: "c0de8000-0000-4000-8000-a00000000003",
    name: "Silver",
    slug: "silver",
    description: "A strong presence on the expo floor.",
    icon: "Medal",
    color_scheme: "silver",
    amount: 750000,
    capacity: null,
    is_featured: false,
    display_order: 3,
    benefits: [
      B("Logo on website and printed guide"),
      B("Booth included", "3m × 3m"),
      B("Delegate passes", "4"),
      B("Social media", "1 post"),
    ],
  },
  {
    id: "c0de8000-0000-4000-8000-a00000000004",
    name: "Bronze",
    slug: "bronze",
    description: "Put your name in front of the sector.",
    icon: "BadgeCheck",
    color_scheme: "bronze",
    amount: 300000,
    capacity: null,
    is_featured: false,
    display_order: 4,
    benefits: [
      B("Logo on website and printed guide"),
      B("Delegate passes", "2"),
    ],
  },
];

const PAYMENT_TERMS =
  "50% within 14 days of approval, the balance before 1 December. Bank details are on the Sponsorship page.";

async function apply() {
  const t = await sequelize.transaction();
  const added = [];
  try {
    for (const { benefits, ...lvl } of LEVELS) {
      const exists = await SponsorshipLevel.findOne({ where: { slug: lvl.slug }, paranoid: false, transaction: t });
      if (exists) {
        console.log(`- ${lvl.name}: level "${lvl.slug}" already exists, left as it is.`);
        continue;
      }
      await SponsorshipLevel.create(
        { ...lvl, currency: "ETB", payment_terms: PAYMENT_TERMS, status: "PUBLISHED" },
        { transaction: t }
      );
      await SponsorshipBenefit.bulkCreate(
        benefits.map((b, i) => ({ ...b, sponsorship_level_id: lvl.id, display_order: i + 1 })),
        { transaction: t }
      );
      added.push(lvl.name);
    }
    await t.commit();
    console.log(added.length ? `Added and published: ${added.join(", ")} (placeholder prices).` : "Nothing to add.");
  } catch (e) {
    await t.rollback();
    throw e;
  }
}

async function undo() {
  const t = await sequelize.transaction();
  try {
    for (const lvl of LEVELS) {
      const used = await Registration.count({ where: { sponsorship_level_id: lvl.id }, transaction: t });
      if (used > 0) {
        console.log(`- ${lvl.name}: ${used} application(s) exist, kept.`);
        continue;
      }
      await SponsorshipBenefit.destroy({ where: { sponsorship_level_id: lvl.id }, force: true, transaction: t });
      await SponsorshipLevel.destroy({ where: { id: lvl.id }, force: true, transaction: t });
      console.log(`- ${lvl.name}: removed.`);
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
