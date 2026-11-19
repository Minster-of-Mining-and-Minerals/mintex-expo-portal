"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class RegistrationResponse extends Model {
    static associate(models) {
      RegistrationResponse.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });
    }
  }

  RegistrationResponse.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      field_key: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      field_label: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      field_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      section_id: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      response_value: {
        type: DataTypes.JSONB,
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
      modelName: "RegistrationResponse",
      tableName: "registration_responses",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return RegistrationResponse;
};

