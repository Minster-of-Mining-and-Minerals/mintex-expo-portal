"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueResolution extends Model {
    static associate(models) {
      IssueResolution.belongsTo(models.Issue, {
        foreignKey: "issue_id",
        as: "issue",
      });
      IssueResolution.belongsTo(models.User, {
        foreignKey: "resolved_by",
        as: "resolvedBy",
      });
      IssueResolution.hasMany(models.IssueResolutionAttachment, {
        foreignKey: "resolution_id",
        as: "attachments",
      });
    }
  }

  IssueResolution.init(
    {
      resolution_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      issue_id: { type: DataTypes.UUID, allowNull: false },
      resolved_by: { type: DataTypes.UUID, allowNull: false },
      action_taken: { type: DataTypes.TEXT, allowNull: false },
      note: { type: DataTypes.TEXT, allowNull: true },
      resolved_at: { type: DataTypes.DATE, allowNull: false },
    },
    {
      sequelize,
      modelName: "IssueResolution",
      tableName: "issue_resolutions",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return IssueResolution;
};
