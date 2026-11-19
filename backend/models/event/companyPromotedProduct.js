"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class CompanyPromotedProduct extends Model {
    static associate(models) {
      CompanyPromotedProduct.belongsTo(models.CompanyExhibitionProfile, {
        foreignKey: "company_profile_id",
        as: "profile",
      });
    }
  }

  CompanyPromotedProduct.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      company_profile_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      images: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      specifications: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      promotional_info: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      inquiry_url: {
        type: DataTypes.STRING(1024),
        allowNull: true,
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
        defaultValue: "APPROVED", // DRAFT, APPROVED, REJECTED
      },
    },
    {
      sequelize,
      modelName: "CompanyPromotedProduct",
      tableName: "company_promoted_products",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return CompanyPromotedProduct;
};

