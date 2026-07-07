"use strict";

const {
  safeCreateTable,
  safeAddColumn,
  tableExists,
} = require("../../../../utils/migrationHelpers");

const PORTAL_SETTINGS_ROW_ID = "c0000000-0000-4000-8000-000000000001";

async function up(queryInterface, Sequelize) {
  await safeCreateTable(queryInterface, "system_portal_settings", {
    settings_id: {
      type: Sequelize.UUID,
      allowNull: false,
      primaryKey: true,
    },
    past_event_registration_enabled: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    },
  });

  if (await tableExists(queryInterface, "system_portal_settings")) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT settings_id FROM system_portal_settings WHERE settings_id = :id LIMIT 1`,
      { replacements: { id: PORTAL_SETTINGS_ROW_ID } }
    );
    if (!existing.length) {
      await queryInterface.bulkInsert("system_portal_settings", [
        {
          settings_id: PORTAL_SETTINGS_ROW_ID,
          past_event_registration_enabled: false,
          updated_at: new Date(),
        },
      ]);
    }
  }

  await safeAddColumn(queryInterface, "event_schedules", "submitter_name", {
    type: Sequelize.STRING(255),
    allowNull: true,
  });

  await safeAddColumn(queryInterface, "event_schedules", "registration_source", {
    type: Sequelize.STRING(32),
    allowNull: false,
    defaultValue: "STAFF",
  });

  if (await tableExists(queryInterface, "event_closure_media")) {
    await queryInterface.sequelize.query(`
      ALTER TABLE event_closure_media
      ALTER COLUMN uploaded_by DROP NOT NULL;
    `).catch(() => {});
  }
}

module.exports = { up };
