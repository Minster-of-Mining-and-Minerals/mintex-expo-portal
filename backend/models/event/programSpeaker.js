"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProgramSpeaker extends Model {
    static associate(models) {
      ProgramSpeaker.belongsTo(models.EventProgram, {
        foreignKey: "program_id",
        as: "program",
      });

      ProgramSpeaker.belongsTo(models.Speaker, {
        foreignKey: "speaker_id",
        as: "speaker",
      });
    }
  }

  ProgramSpeaker.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      program_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      speaker_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      role: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "Presenter", // Keynote Speaker, Panelist, Moderator, Presenter, Guest
      },
      topic_title: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    },
    {
      sequelize,
      modelName: "ProgramSpeaker",
      tableName: "program_speakers",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return ProgramSpeaker;
};

