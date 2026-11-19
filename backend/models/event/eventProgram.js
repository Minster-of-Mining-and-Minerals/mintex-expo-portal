"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventProgram extends Model {
    static associate(models) {
      EventProgram.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      EventProgram.belongsTo(models.EventDay, {
        foreignKey: "event_day_id",
        as: "day",
      });

      EventProgram.belongsTo(models.ProgramCategory, {
        foreignKey: "category_id",
        as: "category",
      });

      EventProgram.belongsTo(models.EventVenue, {
        foreignKey: "venue_id",
        as: "venue",
      });

      EventProgram.hasMany(models.ProgramSpeaker, {
        foreignKey: "program_id",
        as: "speakerAssignments",
      });

      EventProgram.belongsToMany(models.Speaker, {
        through: models.ProgramSpeaker,
        foreignKey: "program_id",
        otherKey: "speaker_id",
        as: "speakers",
      });

      EventProgram.hasMany(models.CompanyEventActivity, {
        foreignKey: "program_id",
        as: "companyActivities",
      });
    }
  }

  EventProgram.init(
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
      event_day_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      category_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      venue_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      short_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      detailed_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      start_time: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      end_time: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      stage_or_area: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      responsible_organizer: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      banner_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      publication_status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "PUBLISHED", // DRAFT, PUBLISHED, CANCELLED
      },
      conflict_override_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "EventProgram",
      tableName: "event_programs",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return EventProgram;
};

