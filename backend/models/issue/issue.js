"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Issue extends Model {
    static associate(models) {
      Issue.belongsTo(models.Structure, {
        foreignKey: "structure_id",
        as: "structure",
      });
      Issue.belongsTo(models.Department, {
        foreignKey: "department_id",
        as: "originDepartment",
      });
      Issue.belongsTo(models.Department, {
        foreignKey: "current_assigned_department_id",
        as: "currentDepartment",
      });
      Issue.belongsTo(models.Structure, {
        foreignKey: "current_assigned_structure_id",
        as: "currentStructure",
      });
      Issue.belongsTo(models.User, {
        foreignKey: "raised_by_user_id",
        as: "raisedBy",
      });
      Issue.belongsTo(models.User, {
        foreignKey: "closed_by",
        as: "closedBy",
      });
      Issue.belongsTo(models.User, {
        foreignKey: "marked_by_user_id",
        as: "markedBy",
      });
      Issue.belongsTo(models.User, {
        foreignKey: "assigned_to_user_id",
        as: "assignedTo",
      });
      Issue.belongsTo(models.IssuePriority, {
        foreignKey: "priority_id",
        as: "priority",
      });
      Issue.belongsTo(models.IssueCategory, {
        foreignKey: "issue_category_id",
        as: "category",
      });
      Issue.hasMany(models.IssueAttachment, {
        foreignKey: "issue_id",
        as: "attachments",
      });
      Issue.hasMany(models.IssueEscalation, {
        foreignKey: "issue_id",
        as: "escalations",
      });
      Issue.hasMany(models.IssueResolution, {
        foreignKey: "issue_id",
        as: "resolutions",
      });
      Issue.hasMany(models.IssueActivityLog, {
        foreignKey: "issue_id",
        as: "activityLogs",
      });
      Issue.hasMany(models.IssueUserAssignment, {
        foreignKey: "issue_id",
        as: "userAssignments",
      });
    }
  }

  Issue.init(
    {
      issue_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      ticket_number: { type: DataTypes.STRING(32), allowNull: false, unique: true },
      is_group_complaint: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      customer_full_name: { type: DataTypes.STRING(180), allowNull: false },
      customer_phone_number: { type: DataTypes.STRING(50), allowNull: false },
      title: { type: DataTypes.STRING(500), allowNull: false },
      reason: { type: DataTypes.TEXT, allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      requested_action: { type: DataTypes.TEXT, allowNull: true },
      issue_category_id: { type: DataTypes.UUID, allowNull: false },
      structure_id: { type: DataTypes.UUID, allowNull: false },
      department_id: { type: DataTypes.UUID, allowNull: false },
      raised_by_user_id: { type: DataTypes.UUID, allowNull: false },
      submitted_by_full_name: { type: DataTypes.STRING(180), allowNull: true },
      submitted_by_sector_name: { type: DataTypes.STRING(180), allowNull: true },
      submitted_by_department_name: { type: DataTypes.STRING(180), allowNull: true },
      submitted_by_role_name: { type: DataTypes.STRING(180), allowNull: true },
      submitted_at: { type: DataTypes.DATE, allowNull: true },
      current_assigned_department_id: { type: DataTypes.UUID, allowNull: false },
      current_assigned_structure_id: { type: DataTypes.UUID, allowNull: false },
      priority_id: { type: DataTypes.UUID, allowNull: true },
      status: {
        type: DataTypes.ENUM(
          "OPEN",
          "IN_PROGRESS",
          "ASSIGNED",
          "ESCALATED",
          "RESOLVED",
          "REOPENED",
          "CLOSED",
          "PENDING"
        ),
        allowNull: false,
        defaultValue: "OPEN",
      },
      marked_by_user_id: { type: DataTypes.UUID, allowNull: true },
      assigned_to_user_id: { type: DataTypes.UUID, allowNull: true },
      marked_at: { type: DataTypes.DATE, allowNull: true },
      status_before_mark: { type: DataTypes.STRING(50), allowNull: true },
      sla_due_at: { type: DataTypes.DATE, allowNull: true },
      escalation_rule_snapshot: { type: DataTypes.JSONB, allowNull: true },
      closed_at: { type: DataTypes.DATE, allowNull: true },
      closed_by: { type: DataTypes.UUID, allowNull: true },
      last_escalated_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "Issue",
      tableName: "issues",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return Issue;
};
