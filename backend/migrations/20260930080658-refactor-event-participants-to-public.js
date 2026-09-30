"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Empty the table since old system users are no longer participants
    await queryInterface.bulkDelete("event_participants", null, {});

    // 2. Drop unique index for user_id and schedule_id
    try {
      await queryInterface.removeIndex(
        "event_participants",
        "unique_user_schedule"
      );
    } catch (error) {
      console.warn("Index unique_user_schedule not found or already removed");
    }

    // 3. Drop user_id foreign key constraint
    try {
      await queryInterface.removeConstraint(
        "event_participants",
        "event_participants_user_id_fkey"
      );
    } catch (error) {
      console.warn("Constraint event_participants_user_id_fkey not found");
    }

    // 4. Remove user_id column
    try {
      await queryInterface.removeColumn("event_participants", "user_id");
    } catch (error) {
      console.warn("Column user_id not found");
    }

    // 5. Add new columns for public participants
    await queryInterface.addColumn("event_participants", "full_name", {
      type: Sequelize.STRING(255),
      allowNull: false,
    });

    await queryInterface.addColumn("event_participants", "phone", {
      type: Sequelize.STRING(20),
      allowNull: false,
    });

    await queryInterface.addColumn("event_participants", "normalized_phone", {
      type: Sequelize.STRING(20),
      allowNull: false,
    });

    await queryInterface.addColumn("event_participants", "profile_picture", {
      type: Sequelize.STRING(255),
      allowNull: false,
    });

    // 6. Add unique constraint for schedule_id and normalized_phone
    await queryInterface.addIndex(
      "event_participants",
      ["schedule_id", "normalized_phone"],
      {
        unique: true,
        name: "unique_schedule_normalized_phone",
      }
    );
  },

  down: async (queryInterface, Sequelize) => {
    // Empty the table
    await queryInterface.bulkDelete("event_participants", null, {});

    await queryInterface.removeIndex(
      "event_participants",
      "unique_schedule_normalized_phone"
    );

    await queryInterface.removeColumn("event_participants", "full_name");
    await queryInterface.removeColumn("event_participants", "phone");
    await queryInterface.removeColumn("event_participants", "normalized_phone");
    await queryInterface.removeColumn("event_participants", "profile_picture");

    await queryInterface.addColumn("event_participants", "user_id", {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: "users",
        key: "user_id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });

    await queryInterface.addIndex(
      "event_participants",
      ["user_id", "schedule_id"],
      {
        unique: true,
        name: "unique_user_schedule",
      }
    );
  },
};
