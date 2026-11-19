"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class CompanyExhibitionProfile extends Model {
    static associate(models) {
      CompanyExhibitionProfile.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      CompanyExhibitionProfile.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      CompanyExhibitionProfile.hasMany(models.CompanyPromotedProduct, {
        foreignKey: "company_profile_id",
        as: "products",
      });

      CompanyExhibitionProfile.hasMany(models.CompanyEventActivity, {
        foreignKey: "company_profile_id",
        as: "activities",
      });
    }
  }

  CompanyExhibitionProfile.init(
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
      registration_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      company_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      logo_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      cover_image_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
      },
      business_category: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      country: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: "Ethiopia",
      },
      website: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      social_links: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      publication_status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "APPROVED", // DRAFT, PENDING_REVIEW, APPROVED, REJECTED, ARCHIVED
      },
      is_featured: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      qr_code_token: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "CompanyExhibitionProfile",
      tableName: "company_exhibition_profiles",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return CompanyExhibitionProfile;
};

