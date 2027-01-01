"use strict";

const { v4: uuidv4 } = require("uuid");
const {
  safeCreateTable,
  safeAddColumn,
  safeAddIndex,
  safeRemoveColumn,
  tableExists,
} = require("../utils/migrationHelpers");

/**
 * Additive: public contact details, contact messages inbox, newsletter subscribers.
 *
 * - system_branding: contact_email, contact_phone, contact_address_en, contact_address_am
 *   (all nullable; the public site hides anything left empty).
 * - New table contact_messages (Help & Contact form submissions).
 * - New table newsletter_subscribers (footer "Subscribe" box).
 * - New permissions contact_messages:read/update and newsletter_subscribers:read/update,
 *   linked to the Super Admin role when it already exists. On a fresh database the
 *   system-users seeder links every permission to Super Admin anyway.
 *
 * No existing data is changed or removed. Idempotent.
 */

const NEW_PERMISSIONS = [
  { resource: "contact_messages", action: "read" },
  { resource: "contact_messages", action: "update" },
  { resource: "newsletter_subscribers", action: "read" },
  { resource: "newsletter_subscribers", action: "update" },
];

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

const BRANDING_COLUMNS = ["contact_email", "contact_phone", "contact_address_en", "contact_address_am"];

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Contact details on the single branding row.
    if (await tableExists(queryInterface, "system_branding")) {
      for (const col of BRANDING_COLUMNS) {
        await safeAddColumn(queryInterface, "system_branding", col, {
          type: Sequelize.TEXT,
          allowNull: true,
        });
      }
    }

    // 2. Contact messages.
    await safeCreateTable(queryInterface, "contact_messages", {
      message_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      first_name: { type: Sequelize.STRING(120), allowNull: false },
      last_name: { type: Sequelize.STRING(120), allowNull: true },
      email: { type: Sequelize.STRING(255), allowNull: false },
      phone: { type: Sequelize.STRING(50), allowNull: true },
      organization: { type: Sequelize.STRING(255), allowNull: true },
      topic: { type: Sequelize.STRING(50), allowNull: false, defaultValue: "GENERAL" },
      message: { type: Sequelize.TEXT, allowNull: false },
      locale: { type: Sequelize.STRING(8), allowNull: true },
      status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "NEW" },
      admin_notes: { type: Sequelize.TEXT, allowNull: true },
      handled_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      handled_at: { type: Sequelize.DATE, allowNull: true },
      ip_address: { type: Sequelize.STRING(64), allowNull: true },
      user_agent: { type: Sequelize.STRING(500), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
    });
    await safeAddIndex(queryInterface, "contact_messages", ["status", "created_at"], {
      name: "contact_messages_status_created_idx",
    });

    // 3. Newsletter subscribers.
    await safeCreateTable(queryInterface, "newsletter_subscribers", {
      subscriber_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "SUBSCRIBED" },
      source: { type: Sequelize.STRING(50), allowNull: true },
      locale: { type: Sequelize.STRING(8), allowNull: true },
      subscribed_at: { type: Sequelize.DATE, allowNull: true },
      unsubscribed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
    });
    await safeAddIndex(queryInterface, "newsletter_subscribers", ["status", "created_at"], {
      name: "newsletter_subscribers_status_created_idx",
    });

    // 4. Permissions.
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
          {
            permission_id: permId,
            resource: perm.resource,
            action: perm.action,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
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
          {
            role_permission_id: uuidv4(),
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permId,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  // Rolling back deletes the stored contact messages and subscribers.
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
    if (await tableExists(queryInterface, "newsletter_subscribers")) {
      await queryInterface.dropTable("newsletter_subscribers");
    }
    if (await tableExists(queryInterface, "contact_messages")) {
      await queryInterface.dropTable("contact_messages");
    }
    if (await tableExists(queryInterface, "system_branding")) {
      for (const col of BRANDING_COLUMNS) {
        await safeRemoveColumn(queryInterface, "system_branding", col);
      }
    }
  },
};
