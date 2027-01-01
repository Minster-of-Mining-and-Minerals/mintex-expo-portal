"use strict";

const { v4: uuidv4 } = require("uuid");
const { safeCreateTable, tableExists } = require("../utils/migrationHelpers");

/**
 * Additive: admin-managed frequently asked questions (Help page + home "FAQs" section).
 *
 * - New table faqs: question, answer (plain text; [link text](/path) makes a link and
 *   {event_title} / {event_dates} / {event_venue} are filled in from the current event),
 *   who it is for (visitors / exhibitors / sponsors), order, "show on home page" and
 *   published switches.
 * - New permissions faqs:read/create/update/delete, linked to the Super Admin role when it exists.
 * - First run only (table empty): the six questions that were written into the Help page are
 *   copied in, so nothing disappears. Nothing existing is changed or removed. Idempotent.
 */

const NEW_PERMISSIONS = ["read", "create", "update", "delete"].map((action) => ({ resource: "faqs", action }));
const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const INITIAL_FAQS = [
  {
    question: "How do I register?",
    answer:
      "Open the [Register](/register) page and choose the option that fits you, for example visitor, exhibitor or media. Fill in the form and submit it. You get a reference number straight away; keep it for any questions.",
    audiences: ["visitors", "exhibitors"],
  },
  {
    question: "When and where is MINTEX?",
    answer: "{event_title} takes place {event_dates} at {event_venue}. See the [event programme](/event) for each day's sessions.",
    audiences: ["visitors"],
  },
  {
    question: "What happens after I register?",
    answer:
      "The organising team reviews your registration. Once it is approved, your digital badge with a QR code is issued. The QR code is scanned at the entrance and at sessions, so keep it on your phone or print it.",
    audiences: ["visitors", "exhibitors"],
  },
  {
    question: "How do I get a booth as an exhibitor?",
    answer:
      "Register as an exhibitor. During registration you can pick a free booth on the [floor plan](/floor-plan). The booth is held for you while the team reviews your application, and confirmed when it is approved.",
    audiences: ["exhibitors"],
  },
  {
    question: "How can my company become a sponsor?",
    answer:
      "Compare the packages on the [Sponsor](/sponsor) page and apply for the one you want. The team reviews your application and contacts you about payment and next steps.",
    audiences: ["sponsors"],
  },
  {
    question: "Something on the website is not working. What should I do?",
    answer:
      "Send us a message with the form on the [Help](/help) page and choose “Website problem” as the topic. Tell us which page you were on and what happened.",
    audiences: [],
  },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    await safeCreateTable(queryInterface, "faqs", {
      faq_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      question: { type: Sequelize.STRING(200), allowNull: false },
      answer: { type: Sequelize.TEXT, allowNull: false },
      audiences: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      show_on_home: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
    });

    const now = new Date();
    const [[{ count }]] = await queryInterface.sequelize.query("SELECT COUNT(*)::int AS count FROM faqs");
    if (count === 0) {
      await queryInterface.bulkInsert(
        "faqs",
        INITIAL_FAQS.map((f, i) => ({
          faq_id: uuidv4(),
          question: f.question,
          answer: f.answer,
          audiences: JSON.stringify(f.audiences),
          sort_order: i,
          show_on_home: true,
          is_published: true,
          created_at: now,
          updated_at: now,
        }))
      );
    }

    const superAdminExists = Boolean(
      await queryInterface.rawSelect("roles", { where: { role_id: SUPER_ADMIN_ROLE_ID } }, ["role_id"])
    );
    for (const perm of NEW_PERMISSIONS) {
      let permId = await queryInterface.rawSelect("permissions", { where: { resource: perm.resource, action: perm.action } }, ["permission_id"]);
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

  // Rolling back deletes the stored questions.
  async down(queryInterface) {
    for (const perm of NEW_PERMISSIONS) {
      const permId = await queryInterface.rawSelect("permissions", { where: { resource: perm.resource, action: perm.action } }, ["permission_id"]);
      if (permId) {
        await queryInterface.bulkDelete("role_permissions", { permission_id: permId });
        await queryInterface.bulkDelete("permissions", { permission_id: permId });
      }
    }
    if (await tableExists(queryInterface, "faqs")) await queryInterface.dropTable("faqs");
  },
};
