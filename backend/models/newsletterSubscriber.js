"use strict";
const { Model } = require("sequelize");

/** An email address signed up through the public footer newsletter box. */
module.exports = (sequelize, DataTypes) => {
  class NewsletterSubscriber extends Model {}

  NewsletterSubscriber.init(
    {
      subscriber_id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "SUBSCRIBED",
        validate: { isIn: [["SUBSCRIBED", "UNSUBSCRIBED"]] },
      },
      source: { type: DataTypes.STRING(50), allowNull: true },
      locale: { type: DataTypes.STRING(8), allowNull: true },
      subscribed_at: { type: DataTypes.DATE, allowNull: true },
      unsubscribed_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "NewsletterSubscriber",
      tableName: "newsletter_subscribers",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return NewsletterSubscriber;
};
