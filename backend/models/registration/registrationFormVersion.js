"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class RegistrationFormVersion extends Model {
    static associate(models) {
      RegistrationFormVersion.belongsTo(models.RegistrationForm, {
        foreignKey: "form_id",
        as: "form",
      });

      RegistrationFormVersion.belongsTo(models.User, {
        foreignKey: "created_by",
        as: "creator",
      });

      RegistrationFormVersion.hasMany(models.Registration, {
        foreignKey: "form_version_id",
        as: "submissions",
      });

      RegistrationFormVersion.hasMany(models.RegistrationCard, {
        foreignKey: "assigned_form_version_id",
        as: "assignedCards",
      });
    }
  }

  RegistrationFormVersion.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      form_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      version_number: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      schema_definition: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      changelog: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      published_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      created_by: {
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
      modelName: "RegistrationFormVersion",
      tableName: "registration_form_versions",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return RegistrationFormVersion;
};

