"use strict";
const { Model } = require("sequelize");

/** One past MINTEX edition (a year): shown on the Gallery page and the home "Previous editions" section. */
module.exports = (sequelize, DataTypes) => {
  class PastEdition extends Model {
    static associate(models) {
      PastEdition.belongsTo(models.User, { foreignKey: "created_by", as: "creator" });
    }
  }

  PastEdition.init(
    {
      edition_id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      year: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      // Ordered photo paths; the first one is the cover.
      images: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
      is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "PastEdition",
      tableName: "past_editions",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return PastEdition;
};
