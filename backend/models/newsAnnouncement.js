"use strict";
const { Model } = require("sequelize");

/** A short admin announcement shown in the home page news bar ("Latest"). */
module.exports = (sequelize, DataTypes) => {
  class NewsAnnouncement extends Model {
    static associate(models) {
      NewsAnnouncement.belongsTo(models.User, { foreignKey: "created_by", as: "creator" });
    }
  }

  NewsAnnouncement.init(
    {
      announcement_id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      tag_en: { type: DataTypes.STRING(24), allowNull: true },
      tag_am: { type: DataTypes.STRING(24), allowNull: true },
      text_en: { type: DataTypes.TEXT, allowNull: false },
      text_am: { type: DataTypes.TEXT, allowNull: true },
      link_url: { type: DataTypes.STRING(500), allowNull: true },
      starts_at: { type: DataTypes.DATE, allowNull: true },
      ends_at: { type: DataTypes.DATE, allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "NewsAnnouncement",
      tableName: "news_announcements",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return NewsAnnouncement;
};
