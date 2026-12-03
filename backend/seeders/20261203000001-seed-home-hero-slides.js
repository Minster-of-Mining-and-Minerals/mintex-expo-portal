"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Default home page hero slideshow (Settings › Website › Home Page Hero).
 *
 * - Media files ship in seeders/assets/home-hero/ (uploads/ is not in git) and are
 *   copied to uploads/attachments/ with an attachments row each.
 * - Runs only while home_hero_slides is empty, so it never overwrites or re-adds
 *   slides an admin has changed or deleted. Safe to re-run.
 * - Fixed ids, so `down` removes exactly what this seeder added.
 */

const ASSETS_DIR = path.join(__dirname, "assets", "home-hero");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "attachments");

const SLIDES = [
  {
    slide_id: "c0de5000-0000-4000-8000-e20000000000",
    attachment_id: "c0dea000-0000-4000-8000-e20000000001",
    asset: "welcome-message.mp4",
    media_type: "VIDEO",
    title_size: "SM",
    is_active: true,
    badge_en: "Welcome message",
    badge_am: "የእንኳን ደህና መጡ መልዕክት",
    title_en: "Welcome to the",
    title_am: "እንኳን ወደ",
    highlight_en: "Ministry of Mines",
    highlight_am: "ማዕድን ሚኒስቴር በደህና መጡ",
    description_en:
      "H.E. Ervin José Massinga, U.S. Ambassador, and H.E. Mark Mitchell, Deputy Assistant Secretary for the Middle East and Africa.",
    description_am:
      "ክቡር ኤርቪን ሆሴ ማሲንጋ፣ የአሜሪካ አምባሳደር፣ እና ክቡር ማርክ ሚቼል፣ ለመካከለኛው ምስራቅ እና አፍሪካ ምክትል ረዳት ጸሐፊ።",
    primary_label_en: null,
    primary_label_am: null,
    primary_url: null,
    secondary_label_en: null,
    secondary_label_am: null,
    secondary_url: null,
  },
  {
    slide_id: "c0de5000-0000-4000-8000-e20000000002",
    attachment_id: "c0dea000-0000-4000-8000-e20000000003",
    asset: "open-pit-mining.jpg",
    media_type: "IMAGE",
    title_size: "LG",
    is_active: true,
    badge_en: "Official MINTEX Expo Platform",
    badge_am: "ይፋዊ የMINTEX Expo መድረክ",
    title_en: "Unleashing Ethiopia’s",
    title_am: "የኢትዮጵያን",
    highlight_en: "Mining Potential",
    highlight_am: "የማዕድን አቅም እናውጣ",
    description_en:
      "Meet the investors, operators and regulators shaping the future of Ethiopian mining, all in one place.",
    description_am:
      "የኢትዮጵያን የማዕድን ዘርፍ የወደፊት እድገት የሚቀርጹ ባለሀብቶችን፣ ኦፕሬተሮችን እና ተቆጣጣሪዎችን በአንድ ቦታ ያግኙ።",
    primary_label_en: "Register now",
    primary_label_am: "አሁን ይመዝገቡ",
    primary_url: "/register",
    secondary_label_en: "Explore the expo",
    secondary_label_am: "ኤክስፖውን ይመልከቱ",
    secondary_url: "/event",
  },
  {
    slide_id: "c0de5000-0000-4000-8000-e20000000004",
    attachment_id: "c0dea000-0000-4000-8000-e20000000005",
    asset: "gemstones.jpg",
    media_type: "IMAGE",
    title_size: "MD",
    is_active: false,
    badge_en: "Exhibition",
    badge_am: "ኤግዚቢሽን",
    title_en: "Discover Ethiopia’s",
    title_am: "የኢትዮጵያን",
    highlight_en: "Mineral Wealth",
    highlight_am: "የማዕድን ሀብት ያግኙ",
    description_en:
      "Gold, gemstones, industrial minerals and more. See what exhibitors from across the country have to offer.",
    description_am:
      "ወርቅ፣ የከበሩ ድንጋዮች፣ የኢንዱስትሪ ማዕድናት እና ሌሎችም። ከመላው ሀገሪቱ የመጡ ኤግዚቢተሮች የሚያቀርቡትን ይመልከቱ።",
    primary_label_en: "See exhibitors",
    primary_label_am: "ኤግዚቢተሮችን ይመልከቱ",
    primary_url: "/exhibitors",
    secondary_label_en: "Floor plan",
    secondary_label_am: "የወለል ፕላን",
    secondary_url: "/floor-plan",
  },
  {
    slide_id: "c0de5000-0000-4000-8000-e20000000006",
    attachment_id: "c0dea000-0000-4000-8000-e20000000007",
    asset: "ore-in-hands.jpg",
    media_type: "IMAGE",
    title_size: "XL",
    is_active: true,
    badge_en: "Sponsorship",
    badge_am: "ስፖንሰርሺፕ",
    title_en: "Grow with",
    title_am: "ከ",
    highlight_en: "MINTEX Expo",
    highlight_am: "MINTEX Expo ጋር ያድጉ",
    description_en: "Put your brand in front of the decision makers of Ethiopia’s mining industry.",
    description_am: "ብራንድዎን በኢትዮጵያ የማዕድን ኢንዱስትሪ ውሳኔ ሰጪዎች ፊት ያቅርቡ።",
    primary_label_en: "Become a sponsor",
    primary_label_am: "ስፖንሰር ይሁኑ",
    primary_url: "/sponsor",
    secondary_label_en: "Register",
    secondary_label_am: "ይመዝገቡ",
    secondary_url: "/register",
  },
  {
    slide_id: "c0de5000-0000-4000-8000-e20000000008",
    attachment_id: "c0dea000-0000-4000-8000-e20000000009",
    asset: "hands.jpg",
    media_type: "IMAGE",
    title_size: "LG",
    is_active: false,
    badge_en: "Official Mintex Expo Platform",
    badge_am: "ይፋዊ Mintex Expo ክስተት አስተዳደር እና አፈጻጸም ግምገማ መድረክ",
    title_en: "Mintex Expo",
    title_am: "Mintex Expo",
    highlight_en: "Ethiopia 2026",
    highlight_am: "Mintex Expo ክስተት አስተዳደር ስርዓት",
    description_en:
      "A comprehensive digital platform for the Mintex Expo program to manage events, monitor implementation progress, and evaluate performance outcomes.",
    description_am:
      "ለ Mintex Expo ፕሮግራም ክስተቶችን ለማስተዳደር፣ የአፈጻጸም ሂደትን ለመከታተል እና የውጤት ግምገማዎችን ለማድረግ የሚያስችል ሁለንተናዊ የዲጂታል መድረክ።",
    primary_label_en: "Browse Events & Sessions",
    primary_label_am: "ክስተቶችን እና ክፍለ ጊዜዎችን ይመልከቱ",
    primary_url: "/browse-events",
    secondary_label_en: "Check Event",
    secondary_label_am: "ክስተት ይፈትሹ",
    secondary_url: "/login",
  },
];

const storedName = (asset) => `seed-home-hero-${asset}`;

async function tableExists(queryInterface, table) {
  const tables = await queryInterface.showAllTables();
  return tables.map((t) => (typeof t === "string" ? t : t.tableName)).includes(table);
}

module.exports = {
  async up(queryInterface) {
    if (!(await tableExists(queryInterface, "home_hero_slides"))) {
      console.log("[seed home hero] home_hero_slides table missing (run migrations first); skipped.");
      return;
    }
    const [[{ count }]] = await queryInterface.sequelize.query(
      "SELECT COUNT(*)::int AS count FROM home_hero_slides"
    );
    if (count > 0) {
      console.log(`[seed home hero] ${count} slide(s) already exist; skipped.`);
      return;
    }

    // Copy the media first, so a missing asset stops the seed before anything is written.
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    for (const s of SLIDES) {
      const src = path.join(ASSETS_DIR, s.asset);
      if (!fs.existsSync(src)) throw new Error(`[seed home hero] missing asset ${src}`);
      const dest = path.join(UPLOAD_DIR, storedName(s.asset));
      if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
    }

    const now = new Date();
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const s of SLIDES) {
        await queryInterface.sequelize.query(
          `INSERT INTO attachments (attachment_id, file_name, file_path, created_at)
           VALUES (:id, :name, :path, :now)
           ON CONFLICT (attachment_id) DO NOTHING`,
          {
            replacements: {
              id: s.attachment_id,
              name: s.asset,
              path: `uploads/attachments/${storedName(s.asset)}`,
              now,
            },
            transaction,
          }
        );
      }

      await queryInterface.bulkInsert(
        "home_hero_slides",
        SLIDES.map(({ attachment_id, asset, ...s }, index) => ({
          ...s,
          media_attachment_id: attachment_id,
          sort_order: index,
          created_at: now,
          updated_at: now,
        })),
        { transaction }
      );
    });

    const shown = SLIDES.filter((s) => s.is_active).length;
    console.log(`[seed home hero] Added ${SLIDES.length} slides (${shown} on the home page).`);
  },

  async down(queryInterface) {
    if (!(await tableExists(queryInterface, "home_hero_slides"))) return;
    await queryInterface.bulkDelete("home_hero_slides", {
      slide_id: SLIDES.map((s) => s.slide_id),
    });
    await queryInterface.bulkDelete("attachments", {
      attachment_id: SLIDES.map((s) => s.attachment_id),
    });
    for (const s of SLIDES) {
      const file = path.join(UPLOAD_DIR, storedName(s.asset));
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
  },
};
