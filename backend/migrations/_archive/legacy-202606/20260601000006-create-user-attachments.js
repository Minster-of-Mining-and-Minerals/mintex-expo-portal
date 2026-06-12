"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("user_attachments", {
      user_attachment_id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "user_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      attachment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "attachments", key: "attachment_id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      purpose: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "profile",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("user_attachments", ["user_id"]);
    await queryInterface.addIndex("user_attachments", ["attachment_id"]);
    await queryInterface.addIndex("user_attachments", ["user_id", "purpose"], {
      unique: true,
      name: "user_attachments_user_id_purpose_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("user_attachments");
  },
};
