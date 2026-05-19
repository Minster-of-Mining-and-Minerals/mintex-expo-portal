"use strict";

const { TIMESTAMPS } = require("../utils/migrationHelpers");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("attendance_permission_categories", {
      category_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...TIMESTAMPS(Sequelize),
    });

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
      { type: Sequelize.TEXT, allowNull: true }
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
      { type: Sequelize.DATE, allowNull: true }
    );
  },

  async down(queryInterface) {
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
    await queryInterface.dropTable("attendance_permission_categories");
  },
};
