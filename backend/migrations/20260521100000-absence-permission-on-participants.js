"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "event_participants",
      "absence_permission_category_id",
      {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "attendance_permission_categories",
          key: "category_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }
    );

    await queryInterface.addColumn(
      "event_participants",
      "absence_permission_description",
      {
        type: Sequelize.TEXT,
        allowNull: true,
      }
    );

    await queryInterface.addColumn(
      "event_participants",
      "absence_permission_granted_by",
      {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }
    );

    await queryInterface.addColumn(
      "event_participants",
      "absence_permission_granted_at",
      {
        type: Sequelize.DATE,
        allowNull: true,
      }
    );

    const [tables] = await queryInterface.sequelize.query(
      `SELECT to_regclass('public.participant_absence_permissions') AS tbl`
    );
    if (tables[0]?.tbl) {
      await queryInterface.sequelize.query(`
        UPDATE event_participants ep
        SET
          absence_permission_category_id = pap.category_id,
          absence_permission_description = pap.description,
          absence_permission_granted_by = pap.permitted_by,
          absence_permission_granted_at = pap.permitted_at
        FROM participant_absence_permissions pap
        WHERE pap.participant_id = ep.participant_id
      `);
      await queryInterface.dropTable("participant_absence_permissions");
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.createTable("participant_absence_permissions", {
      absence_permission_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      participant_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: { model: "event_participants", key: "participant_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      category_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "attendance_permission_categories",
          key: "category_id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      description: { type: Sequelize.TEXT, allowNull: false },
      permitted_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      permitted_at: { type: Sequelize.DATE, allowNull: false },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.sequelize.query(`
      INSERT INTO participant_absence_permissions (
        absence_permission_id, participant_id, category_id, description,
        permitted_by, permitted_at, created_at, updated_at
      )
      SELECT
        gen_random_uuid(), participant_id, absence_permission_category_id,
        absence_permission_description, absence_permission_granted_by,
        absence_permission_granted_at, NOW(), NOW()
      FROM event_participants
      WHERE absence_permission_category_id IS NOT NULL
    `);

    await queryInterface.removeColumn(
      "event_participants",
      "absence_permission_granted_at"
    );
    await queryInterface.removeColumn(
      "event_participants",
      "absence_permission_granted_by"
    );
    await queryInterface.removeColumn(
      "event_participants",
      "absence_permission_description"
    );
    await queryInterface.removeColumn(
      "event_participants",
      "absence_permission_category_id"
    );
  },
};
