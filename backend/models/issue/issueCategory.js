"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class IssueCategory extends Model {
    static associate(models) {
      IssueCategory.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });
      IssueCategory.hasMany(models.Issue, {
        foreignKey: "issue_category_id",
        as: "issues",
      });
    }
  }

  IssueCategory.init(
    {
      issue_category_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: { type: DataTypes.STRING(120), allowNull: false },
      code: { type: DataTypes.STRING(60), allowNull: false, unique: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "IssueCategory",
      tableName: "issue_categories",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return IssueCategory;
};
