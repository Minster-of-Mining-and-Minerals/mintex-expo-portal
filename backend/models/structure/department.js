"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Department extends Model {
    static associate(models) {
      Department.belongsTo(models.Structure, {
        foreignKey: "structure_id",
        as: "structure",
      });

      Department.belongsTo(models.Department, {
        foreignKey: "parent_id",
        as: "parent",
      });

      Department.hasMany(models.Department, {
        foreignKey: "parent_id",
        as: "children",
      });

      Department.hasMany(models.User, {
        foreignKey: "department_id",
        as: "users",
      });
    }
  }

  Department.init(
    {
      department_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      structure_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      parent_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      level: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: "Department",
      tableName: "departments",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      deletedAt: "deleted_at",
      paranoid: true,
      indexes: [
        {
          unique: true,
          fields: ["structure_id", "parent_id", "name"],
        },
      ],
    }
  );

  return Department;
};
