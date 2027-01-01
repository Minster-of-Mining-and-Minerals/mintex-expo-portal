"use strict";

/**
 * Sample announcements for the home page news bar (Website › News Bar).
 * The texts are PLACEHOLDERS: edit, switch off or delete them in the admin.
 * Includes one scheduled item (starts in 30 days) and one switched-off item so every
 * status shows on the admin page.
 *
 * Safe to re-run: an item whose id already exists is left untouched.
 *   npm run seed:news-announcements
 *   npm run seed:news-announcements:undo   (removes only these sample items)
 */

require("dotenv").config();
const { NewsAnnouncement } = require("../models");

const DAY = 86_400_000;
const ID = (n) => `c0de9000-0000-4000-8000-b0000000000${n}`;

const ITEMS = [
  {
    announcement_id: ID(1),
    tag_en: "Deadline",
    text_en: "Early-bird booth prices end on 31 January. Book your space now",
    link_url: "/floor-plan",
  },
  {
    announcement_id: ID(2),
    tag_en: "News",
    tag_am: "ዜና",
    text_en: "Ministerial keynote confirmed for the opening day",
    link_url: "/speakers",
  },
  {
    announcement_id: ID(3),
    tag_en: "Media",
    text_en: "Press accreditation is open for journalists. Contact the media desk",
    link_url: "/help",
  },
  {
    announcement_id: ID(4),
    tag_en: "Notice",
    tag_am: "ማሳሰቢያ",
    text_en: "Visitors: bring your QR badge and a photo ID to the entrance",
    text_am: "ጎብኚዎች፦ ወደ መግቢያው የQR ባጅዎን እና የፎቶ መታወቂያ ይዘው ይምጡ",
    link_url: "/help",
  },
  {
    announcement_id: ID(5),
    tag_en: "Programme",
    text_en: "Investment forum sessions for day 2 are now published",
    link_url: "/event",
    starts_in_days: 30,
  },
  {
    announcement_id: ID(6),
    tag_en: "Transport",
    text_en: "Shuttle bus timetable between hotels and the venue coming soon",
    is_active: false,
  },
];

async function apply() {
  const now = Date.now();
  for (const [i, item] of ITEMS.entries()) {
    const exists = await NewsAnnouncement.findByPk(item.announcement_id);
    if (exists) {
      console.log(`- "${item.text_en}": already there, kept.`);
      continue;
    }
    const { starts_in_days, ...values } = item;
    await NewsAnnouncement.create({
      tag_am: null,
      text_am: null,
      link_url: null,
      is_active: true,
      ...values,
      starts_at: starts_in_days ? new Date(now + starts_in_days * DAY) : null,
      ends_at: null,
      sort_order: i,
    });
    console.log(`+ "${item.text_en}"`);
  }
}

async function undo() {
  const removed = await NewsAnnouncement.destroy({
    where: { announcement_id: ITEMS.map((x) => x.announcement_id) },
  });
  console.log(`- removed ${removed} sample announcement(s).`);
}

(process.argv.includes("--undo") ? undo() : apply())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
