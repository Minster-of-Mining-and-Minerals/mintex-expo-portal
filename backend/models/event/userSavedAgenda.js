"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class UserSavedAgenda extends Model {
    static associate(models) {
      UserSavedAgenda.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      UserSavedAgenda.belongsTo(models.User, {
        foreignKey: "user_id",
        as: "user",
      });
    }
  }

  UserSavedAgenda.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      event_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      client_token: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      item_type: {
        type: DataTypes.STRING(50),
        allowNull: false, // PROGRAM, SPEAKER, EXHIBITOR, ACTIVITY, B2B_MEETING
      },
      item_id: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      has_reminder: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      reminder_minutes_before: {
        type: DataTypes.INTEGER,
        defaultValue: 60,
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
      modelName: "UserSavedAgenda",
      tableName: "user_saved_agendas",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return UserSavedAgenda;
};

