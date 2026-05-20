"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueEscalationAttachment extends Model {
    static associate(models) {
      IssueEscalationAttachment.belongsTo(models.IssueEscalation, {
        foreignKey: "escalation_id",
        as: "escalation",
      });
      IssueEscalationAttachment.belongsTo(models.Attachment, {
        foreignKey: "attachment_id",
        as: "attachment",
      });
      IssueEscalationAttachment.belongsTo(models.User, {
        foreignKey: "uploaded_by",
        as: "uploader",
      });
    }
  }

  IssueEscalationAttachment.init(
    {
      escalation_attachment_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      escalation_id: { type: DataTypes.UUID, allowNull: false },
      attachment_id: { type: DataTypes.UUID, allowNull: false },
      uploaded_by: { type: DataTypes.UUID, allowNull: false },
    },
    {
      sequelize,
      modelName: "IssueEscalationAttachment",
      tableName: "issue_escalation_attachments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return IssueEscalationAttachment;
};
