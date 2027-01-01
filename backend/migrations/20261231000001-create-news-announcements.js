"use strict";

const { v4: uuidv4 } = require("uuid");
const { safeCreateTable, safeAddIndex, tableExists } = require("../utils/migrationHelpers");

/**
 * Additive: admin announcements for the home page news bar ("Latest" ticker).
 *
 * - New table news_announcements: short EN/AM text, optional tag and link, optional
 *   show-from / show-until window, on/off switch and manual order.
 * - New permissions news_announcements:read/create/update/delete, linked to the Super Admin
 *   role when it already exists (on a fresh database the system-users seeder links all).
 *
 * No existing data is changed or removed. Idempotent.
 */

const NEW_PERMISSIONS = ["read", "create", "update", "delete"].map((action) => ({
  resource: "news_announcements",
  action,
}));

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

module.exports = {
  async up(queryInterface, Sequelize) {
    await safeCreateTable(queryInterface, "news_announcements", {
      announcement_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      tag_en: { type: Sequelize.STRING(24), allowNull: true },
      tag_am: { type: Sequelize.STRING(24), allowNull: true },
      text_en: { type: Sequelize.TEXT, allowNull: false },
      text_am: { type: Sequelize.TEXT, allowNull: true },
      link_url: { type: Sequelize.STRING(500), allowNull: true },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      ends_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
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
    await safeAddIndex(queryInterface, "news_announcements", ["is_active", "sort_order"], {
      name: "news_announcements_active_order_idx",
    });

    const now = new Date();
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

  // Rolling back deletes the stored announcements.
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
    if (await tableExists(queryInterface, "news_announcements")) {
      await queryInterface.dropTable("news_announcements");
    }
  },
};
