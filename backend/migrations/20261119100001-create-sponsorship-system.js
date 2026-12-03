"use strict";

const { v4: uuidv4 } = require("uuid");

const SPONSORSHIP_PERMISSIONS = [
  { resource: "sponsorship_levels", action: "view" },
  { resource: "sponsorship_levels", action: "create" },
  { resource: "sponsorship_levels", action: "update" },
  { resource: "sponsorship_levels", action: "publish" },
  { resource: "sponsorship_levels", action: "archive" },
  { resource: "sponsorship_applications", action: "view" },
  { resource: "sponsorship_applications", action: "update" },
  { resource: "sponsorship_payments", action: "verify" },
  { resource: "sponsorship_applications", action: "export" },
];

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";

/**
 * On a fresh database the roles are created by the seeders, which run after all
 * migrations (and give the Super Admin role every permission). So only link a
 * permission to Super Admin here when that role already exists.
 */
async function superAdminRoleExists(queryInterface) {
  const id = await queryInterface.rawSelect(
    "roles",
    { where: { role_id: SUPER_ADMIN_ROLE_ID } },
    ["role_id"]
  );
  return Boolean(id);
}

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const now = new Date();

    // 1. Create sponsorship_levels table
    await queryInterface.createTable("sponsorship_levels", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      detailed_description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      icon: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "Award",
      },
      badge_text: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      color_scheme: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: "gold",
      },
      amount: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0.0,
      },
      currency: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      payment_terms: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      deposit_amount: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, PUBLISHED, UNPUBLISHED, ARCHIVED
      },
      opening_date: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      closing_date: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      capacity: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      updated_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // 2. Create sponsorship_level_benefits table
    await queryInterface.createTable("sponsorship_level_benefits", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      sponsorship_level_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "sponsorship_levels",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      icon: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // 3. Extend registrations table with sponsorship and payment fields
    await queryInterface.addColumn("registrations", "sponsorship_level_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: "sponsorship_levels",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addColumn("registrations", "required_amount_snapshot", {
      type: Sequelize.DECIMAL(14, 2),
      allowNull: true,
    });

    await queryInterface.addColumn("registrations", "currency_snapshot", {
      type: Sequelize.STRING(10),
      allowNull: true,
      defaultValue: "ETB",
    });

    await queryInterface.addColumn("registrations", "payment_terms_snapshot", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn("registrations", "payment_status", {
      type: Sequelize.STRING(50),
      allowNull: false,
      defaultValue: "NOT_PAID", // NOT_PAID, PARTIALLY_PAID, PAID, PAYMENT_PENDING, PAYMENT_VERIFICATION_REQUIRED, REFUNDED
    });

    await queryInterface.addColumn("registrations", "payment_reference", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    // 4. Create sponsorship_payments table
    await queryInterface.createTable("sponsorship_payments", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      registration_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "registrations",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      sponsorship_level_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "sponsorship_levels",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      amount: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: false,
      },
      currency: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      payment_method: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "Bank Transfer",
      },
      transaction_reference: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      payment_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "PENDING", // PENDING, VERIFIED, REJECTED
      },
      receipt_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      verified_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      verified_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // 5. Add indexes
    await queryInterface.addIndex("sponsorship_levels", ["status"]);
    await queryInterface.addIndex("sponsorship_levels", ["slug"]);
    await queryInterface.addIndex("sponsorship_levels", ["display_order"]);
    await queryInterface.addIndex("sponsorship_level_benefits", ["sponsorship_level_id"]);
    await queryInterface.addIndex("registrations", ["sponsorship_level_id"]);
    await queryInterface.addIndex("registrations", ["payment_status"]);
    await queryInterface.addIndex("sponsorship_payments", ["registration_id"]);

    // 6. Seed Sponsorship Permissions and assign to Super Admin
    for (const perm of SPONSORSHIP_PERMISSIONS) {
      const existing = await queryInterface.rawSelect(
        "permissions",
        {
          where: {
            resource: perm.resource,
            action: perm.action,
          },
        },
        ["permission_id"]
      );

      let permId = existing;
      if (!permId) {
        permId = uuidv4();
        await queryInterface.bulkInsert("permissions", [
          {
            permission_id: permId,
            resource: perm.resource,
            action: perm.action,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }

      const rolePermExisting = await queryInterface.rawSelect(
        "role_permissions",
        {
          where: {
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permId,
          },
        },
        ["role_permission_id"]
      );

      if (!rolePermExisting && (await superAdminRoleExists(queryInterface))) {
        await queryInterface.bulkInsert("role_permissions", [
          {
            role_permission_id: uuidv4(),
            role_id: SUPER_ADMIN_ROLE_ID,
            permission_id: permId,
            is_active: true,
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("sponsorship_payments");
    await queryInterface.removeColumn("registrations", "payment_reference");
    await queryInterface.removeColumn("registrations", "payment_status");
    await queryInterface.removeColumn("registrations", "payment_terms_snapshot");
    await queryInterface.removeColumn("registrations", "currency_snapshot");
    await queryInterface.removeColumn("registrations", "required_amount_snapshot");
    await queryInterface.removeColumn("registrations", "sponsorship_level_id");
    await queryInterface.dropTable("sponsorship_level_benefits");
    await queryInterface.dropTable("sponsorship_levels");
  },
};

