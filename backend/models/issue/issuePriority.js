"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssuePriority extends Model {
    static associate(models) {
      IssuePriority.belongsTo(models.Structure, {
        foreignKey: "target_structure_id",
        as: "targetStructure",
      });
      IssuePriority.belongsTo(models.Department, {
        foreignKey: "target_department_id",
        as: "targetDepartment",
      });
      IssuePriority.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });
      IssuePriority.hasMany(models.Issue, {
        foreignKey: "priority_id",
        as: "issues",
      });
    }
  }

  IssuePriority.init(
    {
      priority_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: { type: DataTypes.STRING(120), allowNull: false },
      code: { type: DataTypes.STRING(60), allowNull: false, unique: true },
      color: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "#64748b" },
      description: { type: DataTypes.TEXT, allowNull: true },
      escalation_mode: {
        type: DataTypes.ENUM(
          "NORMAL_FLOW",
          "DIRECT_TO_PARENT",
          "DIRECT_TO_TOP_DEPARTMENT",
          "DIRECT_TO_TOP_STRUCTURE",
          "DIRECT_TO_SPECIFIC_DEPARTMENT",
          "DIRECT_TO_SPECIFIC_STRUCTURE"
        ),
        allowNull: false,
        defaultValue: "NORMAL_FLOW",
      },
      auto_escalate_enabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      target_structure_id: { type: DataTypes.UUID, allowNull: true },
      target_department_id: { type: DataTypes.UUID, allowNull: true },
      max_department_levels_to_skip: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      max_structure_levels_to_skip: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      sla_hours: { type: DataTypes.INTEGER, allowNull: true },
      auto_escalate_after_hours: { type: DataTypes.INTEGER, allowNull: true },
      require_approval_before_close: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      require_top_department_review: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      require_structure_admin_approval: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      reopen_after_value: { type: DataTypes.INTEGER, allowNull: true },
      reopen_after_unit: {
        type: DataTypes.ENUM("HOUR", "DAY", "WEEK"),
        allowNull: true,
      },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "IssuePriority",
      tableName: "issue_priorities",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return IssuePriority;
};
