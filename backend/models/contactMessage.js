"use strict";
const { Model } = require("sequelize");

/** A message sent from the public Help & Contact form. Read and handled in the admin inbox. */
module.exports = (sequelize, DataTypes) => {
  class ContactMessage extends Model {
    static associate(models) {
      ContactMessage.belongsTo(models.User, {
        foreignKey: "handled_by",
        as: "handler",
      });
    }
  }

  ContactMessage.init(
    {
      message_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      first_name: { type: DataTypes.STRING(120), allowNull: false },
      last_name: { type: DataTypes.STRING(120), allowNull: true },
      email: { type: DataTypes.STRING(255), allowNull: false },
      phone: { type: DataTypes.STRING(50), allowNull: true },
      organization: { type: DataTypes.STRING(255), allowNull: true },
      topic: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "GENERAL",
        validate: { isIn: [["GENERAL", "REGISTRATION", "EXHIBITING", "SPONSORSHIP", "MEDIA", "TECHNICAL"]] },
      },
      message: { type: DataTypes.TEXT, allowNull: false },
      locale: { type: DataTypes.STRING(8), allowNull: true },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "NEW",
        validate: { isIn: [["NEW", "READ", "REPLIED", "ARCHIVED"]] },
      },
      admin_notes: { type: DataTypes.TEXT, allowNull: true },
      handled_by: { type: DataTypes.UUID, allowNull: true },
      handled_at: { type: DataTypes.DATE, allowNull: true },
      ip_address: { type: DataTypes.STRING(64), allowNull: true },
      user_agent: { type: DataTypes.STRING(500), allowNull: true },
    },
    {
      sequelize,
      modelName: "ContactMessage",
      tableName: "contact_messages",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return ContactMessage;
};
