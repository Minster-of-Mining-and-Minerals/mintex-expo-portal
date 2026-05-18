"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class UserAttachment extends Model {
    static associate(models) {
      UserAttachment.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });
      UserAttachment.belongsTo(models.Attachment, {
        foreignKey: "attachment_id",
        as: "attachment",
      });
    }
  }

  UserAttachment.init(
    {
      user_attachment_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      attachment_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      purpose: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "profile",
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "UserAttachment",
      tableName: "user_attachments",
      timestamps: false,
      underscored: true,
    }
  );

  return UserAttachment;
};
