"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class CompanyExhibitionAllocation extends Model {
    static associate(models) {
      CompanyExhibitionAllocation.belongsTo(models.Event, {
        foreignKey: "event_id",
        as: "event",
      });

      CompanyExhibitionAllocation.belongsTo(models.Registration, {
        foreignKey: "registration_id",
        as: "registration",
      });

      CompanyExhibitionAllocation.belongsTo(models.ExhibitionSlot, {
        foreignKey: "exhibition_slot_id",
        as: "slot",
      });

      CompanyExhibitionAllocation.belongsTo(models.User, {
        foreignKey: "allocated_by",
        as: "allocator",
      });
    }
  }

  CompanyExhibitionAllocation.init(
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
      exhibition_slot_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      company_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      allocation_status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "ALLOCATED", // ALLOCATED, CONFIRMED, RELEASED, CANCELLED
      },
      allocated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      allocated_by: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      release_reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "CompanyExhibitionAllocation",
      tableName: "company_exhibition_allocations",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    }
  );

  return CompanyExhibitionAllocation;
};

