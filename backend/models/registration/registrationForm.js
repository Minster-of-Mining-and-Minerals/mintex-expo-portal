"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class RegistrationForm extends Model {
    static associate(models) {
      RegistrationForm.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });

      RegistrationForm.belongsTo(models.User, {
        foreignKey: "updated_by",
        as: "updater",
      });

      RegistrationForm.hasMany(models.RegistrationFormVersion, {
        foreignKey: "form_id",
        as: "versions",
      });

      RegistrationForm.belongsTo(models.RegistrationFormVersion, {
        foreignKey: "current_version_id",
        as: "currentVersion",
      });

      RegistrationForm.hasMany(models.RegistrationCard, {
        foreignKey: "form_id",
        as: "cards",
      });

      RegistrationForm.hasMany(models.Registration, {
        foreignKey: "form_id",
        as: "submissions",
      });
    }
  }

  RegistrationForm.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "General",
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, ACTIVE, ARCHIVED
      },
      current_version_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      created_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      updated_by: {
        type: DataTypes.UUID,
        allowNull: true,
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
      modelName: "RegistrationForm",
      tableName: "registration_forms",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return RegistrationForm;
};

