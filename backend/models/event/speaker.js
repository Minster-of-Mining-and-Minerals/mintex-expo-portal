"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Speaker extends Model {
    static associate(models) {
      Speaker.hasMany(models.ProgramSpeaker, {
        foreignKey: "speaker_id",
        as: "programAssignments",
      });

      Speaker.belongsToMany(models.EventProgram, {
        through: models.ProgramSpeaker,
        foreignKey: "speaker_id",
        otherKey: "program_id",
        as: "programs",
      });
    }
  }

  Speaker.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      photo_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      job_title: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      organization: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      biography: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      country: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: "Ethiopia",
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      linkedin_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      twitter_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      website_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      expertise_areas: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      category: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Keynote Speaker",
      },
      is_featured: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      display_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "ACTIVE",
      },
    },
    {
      sequelize,
      modelName: "Speaker",
      tableName: "speakers",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return Speaker;
};

