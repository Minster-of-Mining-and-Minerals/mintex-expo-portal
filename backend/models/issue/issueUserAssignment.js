"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueUserAssignment extends Model {
    static associate(models) {
      IssueUserAssignment.belongsTo(models.Issue, {
        foreignKey: "issue_id",
        as: "issue",
      });
      IssueUserAssignment.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });
      IssueUserAssignment.belongsTo(models.User, {
        foreignKey: "assigned_by",
        as: "assignedBy",
      });
    }
  }

  IssueUserAssignment.init(
    {
      issue_user_assignment_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      issue_id: { type: DataTypes.UUID, allowNull: false },
      user_id: { type: DataTypes.UUID, allowNull: false },
      assigned_by: { type: DataTypes.UUID, allowNull: true },
      note: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      sequelize,
      modelName: "IssueUserAssignment",
      tableName: "issue_user_assignments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return IssueUserAssignment;
};
