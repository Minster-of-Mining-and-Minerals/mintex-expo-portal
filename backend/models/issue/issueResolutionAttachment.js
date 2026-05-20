"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueResolutionAttachment extends Model {
    static associate(models) {
      IssueResolutionAttachment.belongsTo(models.IssueResolution, {
        foreignKey: "resolution_id",
        as: "resolution",
      });
      IssueResolutionAttachment.belongsTo(models.Attachment, {
        foreignKey: "attachment_id",
        as: "attachment",
      });
      IssueResolutionAttachment.belongsTo(models.User, {
        foreignKey: "uploaded_by",
        as: "uploader",
      });
    }
  }

  IssueResolutionAttachment.init(
    {
      resolution_attachment_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      resolution_id: { type: DataTypes.UUID, allowNull: false },
      attachment_id: { type: DataTypes.UUID, allowNull: false },
      uploaded_by: { type: DataTypes.UUID, allowNull: false },
    },
    {
      sequelize,
      modelName: "IssueResolutionAttachment",
      tableName: "issue_resolution_attachments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return IssueResolutionAttachment;
};
