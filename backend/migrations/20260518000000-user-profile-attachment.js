"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("user_attachments", {
      user_attachment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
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

    await queryInterface.addColumn("users", "profile_image_attachment_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "attachments", key: "attachment_id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.removeColumn("users", "profile_image");
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "profile_image", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.removeColumn("users", "profile_image_attachment_id");
    await queryInterface.dropTable("user_attachments");
  },
};
