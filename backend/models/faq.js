"use strict";
const { Model } = require("sequelize");

/** One frequently asked question: shown on the Help page and (optionally) the home "FAQs" section. */
module.exports = (sequelize, DataTypes) => {
  class Faq extends Model {
    static associate(models) {
      Faq.belongsTo(models.User, { foreignKey: "created_by", as: "creator" });
    }
  }

  Faq.init(
    {
      faq_id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      question: { type: DataTypes.STRING(200), allowNull: false },
      // Plain text. [text](/path) becomes a link; {event_title}, {event_dates}, {event_venue} are filled in.
      answer: { type: DataTypes.TEXT, allowNull: false },
      // Any of "visitors", "exhibitors", "sponsors"; empty = general question.
      audiences: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      show_on_home: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "Faq",
      tableName: "faqs",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return Faq;
};
