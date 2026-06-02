"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueActivityLog extends Model {
    static associate(models) {
      IssueActivityLog.belongsTo(models.Issue, {
        foreignKey: "issue_id",
        as: "issue",
      });
      IssueActivityLog.belongsTo(models.User, {
        foreignKey: "actor_user_id",
        as: "actor",
      });
      IssueActivityLog.belongsTo(models.Department, {
        foreignKey: "from_department_id",
        as: "fromDepartment",
      });
      IssueActivityLog.belongsTo(models.Department, {
        foreignKey: "to_department_id",
        as: "toDepartment",
      });
      IssueActivityLog.belongsTo(models.Structure, {
        foreignKey: "from_structure_id",
        as: "fromStructure",
      });
      IssueActivityLog.belongsTo(models.Structure, {
        foreignKey: "to_structure_id",
        as: "toStructure",
      });
    }
  }

  IssueActivityLog.init(
    {
      activity_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      issue_id: { type: DataTypes.UUID, allowNull: false },
      action: {
        type: DataTypes.ENUM(
          "CREATED",
          "ASSIGNED",
          "ESCALATED",
          "RESOLVED",
          "REOPENED",
          "CLOSED",
          "STATUS_CHANGED",
          "COMMENT",
          "MARKED",
          "RELEASED",
          "ASSIGNED_TO_USER",
          "USER_UNASSIGNED",
          "DEPARTMENT_UNASSIGNED"
        ),
        allowNull: false,
      },
      actor_user_id: { type: DataTypes.UUID, allowNull: true },
      from_department_id: { type: DataTypes.UUID, allowNull: true },
      to_department_id: { type: DataTypes.UUID, allowNull: true },
      from_structure_id: { type: DataTypes.UUID, allowNull: true },
      to_structure_id: { type: DataTypes.UUID, allowNull: true },
      previous_status: { type: DataTypes.STRING(50), allowNull: true },
      new_status: { type: DataTypes.STRING(50), allowNull: true },
      note: { type: DataTypes.TEXT, allowNull: true },
      metadata: { type: DataTypes.JSONB, allowNull: true },
      is_automatic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      sequelize,
      modelName: "IssueActivityLog",
      tableName: "issue_activity_logs",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return IssueActivityLog;
};
