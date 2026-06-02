"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class MobileApkRole extends Model {
    static associate(models) {
      MobileApkRole.hasMany(models.User, {
        foreignKey: "apk_role",
        sourceKey: "code",
        as: "users",
      });

      MobileApkRole.belongsToMany(models.Permission, {
        through: models.MobileApkRolePermission,
        foreignKey: "apk_role",
        otherKey: "permission_id",
        as: "permissions",
      });
    }
  }

  MobileApkRole.init(
    {
      code: {
        type: DataTypes.STRING(32),
        primaryKey: true,
        allowNull: false,
      },
      display_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      sort_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "MobileApkRole",
      tableName: "mobile_apk_roles",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return MobileApkRole;
};
