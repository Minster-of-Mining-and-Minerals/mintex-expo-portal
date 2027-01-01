"use strict";

const { v4: uuidv4 } = require("uuid");
const { safeCreateTable, tableExists } = require("../utils/migrationHelpers");

/**
 * Additive: admin-managed past editions (Gallery page + home "Previous editions" section).
 *
 * - New table past_editions: one row per year (title, description, ordered photo list,
 *   published switch). The first photo is the cover.
 * - New table past_editions_settings: a single row for the home section (highlights video,
 *   poster, "Watch" link and label, headline figure, intro text).
 * - New permissions past_editions:read/create/update/delete, linked to the Super Admin role
 *   when it already exists (on a fresh database the system-users seeder links all).
 * - First run only: the four editions that were hard-coded in the frontend (2022–2025) and the
 *   current section content are copied in, so nothing disappears from the site. Rows are added
 *   only while the tables are empty; nothing existing is changed or removed. Idempotent.
 */

const NEW_PERMISSIONS = ["read", "create", "update", "delete"].map((action) => ({
  resource: "past_editions",
  action,
}));

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

// Photos are the sample images shipped with the frontend (public/gallery/sample), the same ones
// the Gallery showed before; the original photo addresses on mintexethiopia2025.et no longer load.
const S = (name) => `/gallery/sample/${name}.webp`;
const INITIAL_EDITIONS = [
  {
    year: 2025,
    title: "Mintex Ethiopia 2025",
    description:
      "MINTEX Ethiopia 2025 is set to be the most ambitious edition yet of Ethiopia’s Mining & Technology Expo. Organized by the Ministry of Mines, this year’s expo will showcase cutting-edge technologies, sustainable mining practices, and investment opportunities across the mineral value chain. The event will bring together local and international investors, technology providers, policymakers, and SMEs to explore collaboration, innovation, and transformative growth. Key features will include thematic forums, hands-on demonstrations, mineral displays, investor matchmaking, and sessions on mining policy and environmental stewardship.",
    images: ["pit-a", "hands-c", "gems-b", "black-a", "stones-a", "ore-c", "trucks-c", "stones-c"].map(S),
  },
  {
    year: 2024,
    title: "Mintex Ethiopia 2024",
    description:
      "The third edition of MINTEX Ethiopia focused on showcasing Ethiopia's rich mineral resources and attracting international investment. The expo featured a wide range of activities, including promoting minerals, creating market linkages for mineral products, showcasing and promoting technology, and holding various forums on the opportunities, challenges, solutions, and successes of the mining sector. President Taye Atske Selassie emphasized the government's commitment to unlocking the full potential of Ethiopia's vast mineral resources.",
    images: ["site-b", "black-c", "gems-c", "ore-a", "stones-b", "hands-a", "pit-c"].map(S),
  },
  {
    year: 2023,
    title: "Mintex Ethiopia 2023",
    description:
      "The second edition of MINTEX Ethiopia expanded its scope, attracting a diverse array of stakeholders including miners, investors, and technology providers. The event featured a symposium on 'Investing in Ethiopia' and fostered direct industry engagements.",
    images: ["hands-a", "pit-c", "stones-a", "black-b", "gems-b", "ore-c"].map(S),
  },
  {
    year: 2022,
    title: "Mintex Ethiopia 2022",
    description:
      "The inaugural MINTEX Ethiopia expo aimed to position Ethiopia as a prominent hub for mining and technology in Africa. Over 270 local and international companies participated, showcasing innovations across the mining value chain. A highlight was the debut of the EthiopianMinerals.apk, a gemstone trading platform developed by Eagle-Lion Systems Plc, facilitating direct trades and auctions for gemstones like opal and minerals such as tantalum.",
    images: ["trucks-c", "ore-a", "black-a", "gems-c", "stones-b", "hands-c"].map(S),
  },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const userFk = {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "user_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    };
    const stamps = {
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
    };

    await safeCreateTable(queryInterface, "past_editions", {
      edition_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      year: { type: Sequelize.INTEGER, allowNull: false, unique: true },
      title: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      images: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: userFk,
      ...stamps,
    });

    await safeCreateTable(queryInterface, "past_editions_settings", {
      settings_id: { type: Sequelize.INTEGER, primaryKey: true, allowNull: false, defaultValue: 1 },
      video_url: { type: Sequelize.STRING(500), allowNull: true },
      poster_url: { type: Sequelize.STRING(500), allowNull: true },
      watch_url: { type: Sequelize.STRING(500), allowNull: true },
      watch_label: { type: Sequelize.STRING(80), allowNull: true },
      figure_value: { type: Sequelize.STRING(12), allowNull: true },
      figure_label: { type: Sequelize.STRING(60), allowNull: true },
      intro_text: { type: Sequelize.STRING(400), allowNull: true },
      updated_by: userFk,
      ...stamps,
    });

    const now = new Date();

    // First run only: copy in what the site showed before.
    const [[{ count: editionCount }]] = await queryInterface.sequelize.query(
      "SELECT COUNT(*)::int AS count FROM past_editions"
    );
    if (editionCount === 0) {
      await queryInterface.bulkInsert(
        "past_editions",
        INITIAL_EDITIONS.map((e) => ({
          edition_id: uuidv4(),
          year: e.year,
          title: e.title,
          description: e.description,
          images: JSON.stringify(e.images),
          is_published: true,
          created_at: now,
          updated_at: now,
        }))
      );
    }
    const [[{ count: settingsCount }]] = await queryInterface.sequelize.query(
      "SELECT COUNT(*)::int AS count FROM past_editions_settings"
    );
    if (settingsCount === 0) {
      await queryInterface.bulkInsert("past_editions_settings", [
        {
          settings_id: 1,
          video_url: null, // empty = the built-in 2022 highlights reel shipped with the site
          poster_url: null,
          watch_url: "https://www.youtube.com/watch?v=GJ03eXZA2I0",
          watch_label: "Watch the 2022 opening ceremony",
          figure_value: "270+",
          figure_label: "companies at the first edition",
          intro_text: null, // empty = the default text
          created_at: now,
          updated_at: now,
        },
      ]);
    }

    const superAdminExists = Boolean(
      await queryInterface.rawSelect("roles", { where: { role_id: SUPER_ADMIN_ROLE_ID } }, ["role_id"])
    );
    for (const perm of NEW_PERMISSIONS) {
      let permId = await queryInterface.rawSelect(
        "permissions",
        { where: { resource: perm.resource, action: perm.action } },
        ["permission_id"]
      );
      if (!permId) {
        permId = uuidv4();
        await queryInterface.bulkInsert("permissions", [
          { permission_id: permId, resource: perm.resource, action: perm.action, is_active: true, created_at: now, updated_at: now },
        ]);
      }
      if (!superAdminExists) continue;
      const linked = await queryInterface.rawSelect(
        "role_permissions",
        { where: { role_id: SUPER_ADMIN_ROLE_ID, permission_id: permId } },
        ["role_permission_id"]
      );
      if (!linked) {
        await queryInterface.bulkInsert("role_permissions", [
          { role_permission_id: uuidv4(), role_id: SUPER_ADMIN_ROLE_ID, permission_id: permId, is_active: true, created_at: now, updated_at: now },
        ]);
      }
    }
  },

  // Rolling back deletes the stored editions and settings.
  async down(queryInterface) {
    for (const perm of NEW_PERMISSIONS) {
      const permId = await queryInterface.rawSelect(
        "permissions",
        { where: { resource: perm.resource, action: perm.action } },
        ["permission_id"]
      );
      if (permId) {
        await queryInterface.bulkDelete("role_permissions", { permission_id: permId });
        await queryInterface.bulkDelete("permissions", { permission_id: permId });
      }
    }
    for (const t of ["past_editions_settings", "past_editions"]) {
      if (await tableExists(queryInterface, t)) await queryInterface.dropTable(t);
    }
  },
};
