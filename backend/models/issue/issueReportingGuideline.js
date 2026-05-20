"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueReportingGuideline extends Model {
    static associate(models) {
      IssueReportingGuideline.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });
    }
  }

  IssueReportingGuideline.init(
    {
      guideline_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      title: { type: DataTypes.STRING(200), allowNull: false },
      intro: { type: DataTypes.TEXT, allowNull: true },
      items: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "IssueReportingGuideline",
      tableName: "issue_reporting_guidelines",
      underscored: true,
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return IssueReportingGuideline;
};
