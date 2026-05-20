"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueEscalation extends Model {
    static associate(models) {
      IssueEscalation.belongsTo(models.Issue, {
        foreignKey: "issue_id",
        as: "issue",
      });
      IssueEscalation.belongsTo(models.Structure, {
        foreignKey: "from_structure_id",
        as: "fromStructure",
      });
      IssueEscalation.belongsTo(models.Structure, {
        foreignKey: "to_structure_id",
        as: "toStructure",
      });
      IssueEscalation.belongsTo(models.Department, {
        foreignKey: "from_department_id",
        as: "fromDepartment",
      });
      IssueEscalation.belongsTo(models.Department, {
        foreignKey: "to_department_id",
        as: "toDepartment",
      });
      IssueEscalation.belongsTo(models.User, {
        foreignKey: "escalated_by",
        as: "escalatedBy",
      });
      IssueEscalation.hasMany(models.IssueEscalationAttachment, {
        foreignKey: "escalation_id",
        as: "attachments",
      });
    }
  }

  IssueEscalation.init(
    {
      escalation_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      issue_id: { type: DataTypes.UUID, allowNull: false },
      from_structure_id: { type: DataTypes.UUID, allowNull: false },
      to_structure_id: { type: DataTypes.UUID, allowNull: false },
      from_department_id: { type: DataTypes.UUID, allowNull: true },
      to_department_id: { type: DataTypes.UUID, allowNull: true },
      escalated_by: { type: DataTypes.UUID, allowNull: false },
      escalation_reason: { type: DataTypes.TEXT, allowNull: false },
      note: { type: DataTypes.TEXT, allowNull: true },
      direction: {
        type: DataTypes.ENUM("UP", "DOWN", "ASSIGN", "AUTO"),
        allowNull: false,
        defaultValue: "UP",
      },
      is_automatic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      rule_snapshot: { type: DataTypes.JSONB, allowNull: true },
    },
    {
      sequelize,
      modelName: "IssueEscalation",
      tableName: "issue_escalations",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
    }
  );

  return IssueEscalation;
};
