"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class EventClosureMedia extends Model {
    static associate(models) {
      EventClosureMedia.belongsTo(models.EventSchedule, {
        foreignKey: "schedule_id",
        as: "schedule",
      });
      EventClosureMedia.belongsTo(models.Structure, {
        foreignKey: "structure_id",
        as: "structure",
      });
      EventClosureMedia.belongsTo(models.Attachment, {
        foreignKey: "attachment_id",
        as: "attachment",
      });
      EventClosureMedia.belongsTo(models.User, {
        foreignKey: "uploaded_by",
        as: "uploader",
      });
    }
  }

  EventClosureMedia.init(
    {
      event_closure_media_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      schedule_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      structure_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      media_type: {
        type: DataTypes.ENUM("RECORDING", "SESSION_PHOTO", "REFERENCE_DOCUMENT"),
        allowNull: false,
      },
      attachment_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      uploaded_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "EventClosureMedia",
      tableName: "event_closure_media",
      timestamps: false,
      underscored: true,
    }
  );

  return EventClosureMedia;
};
