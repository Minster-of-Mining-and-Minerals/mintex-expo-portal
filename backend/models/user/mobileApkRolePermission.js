"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class MobileApkRolePermission extends Model {
    static associate(models) {
      MobileApkRolePermission.belongsTo(models.MobileApkRole, {
        foreignKey: "apk_role",
        targetKey: "code",
        as: "mobileApkRole",
      });
      MobileApkRolePermission.belongsTo(models.Permission, {
        foreignKey: "permission_id",
        as: "permission",
      });
    }
  }

  MobileApkRolePermission.init(
    {
      apk_role: {
        type: DataTypes.STRING(32),
        allowNull: false,
        primaryKey: true,
      },
      permission_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "MobileApkRolePermission",
      tableName: "mobile_apk_role_permissions",
      timestamps: false,
      underscored: true,
    }
  );

  return MobileApkRolePermission;
};
