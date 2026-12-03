"use strict";

const { v4: uuidv4 } = require("uuid");

const EVENT_PERMISSIONS = [
  { resource: "events", action: "view" },
  { resource: "events", action: "create" },
  { resource: "events", action: "update" },
  { resource: "events", action: "delete" },
  { resource: "events", action: "publish" },
  { resource: "event_days", action: "view" },
  { resource: "event_days", action: "manage" },
  { resource: "program_categories", action: "manage" },
  { resource: "event_programs", action: "view" },
  { resource: "event_programs", action: "create" },
  { resource: "event_programs", action: "update" },
  { resource: "event_programs", action: "delete" },
  { resource: "speakers", action: "view" },
  { resource: "speakers", action: "create" },
  { resource: "speakers", action: "update" },
  { resource: "speakers", action: "delete" },
  { resource: "exhibition", action: "view" },
  { resource: "exhibition", action: "manage" },
  { resource: "exhibition", action: "allocate" },
  { resource: "company_showcase", action: "view" },
  { resource: "company_showcase", action: "manage" },
  { resource: "company_showcase", action: "approve" },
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

    // Helper to safely add column if not exists
    const safeAddColumn = async (table, col, def) => {
      try {
        await queryInterface.addColumn(table, col, def);
      } catch (err) {
        // column may already exist
      }
    };

    // 1. Enhance events table
    await safeAddColumn("events", "slug", {
      type: Sequelize.STRING(255),
      allowNull: true,
      unique: true,
    });
    await safeAddColumn("events", "edition", {
      type: Sequelize.STRING(50),
      allowNull: true,
    });
    await safeAddColumn("events", "short_description", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await safeAddColumn("events", "banner_url", {
      type: Sequelize.STRING(1024),
      allowNull: true,
    });
    await safeAddColumn("events", "logo_url", {
      type: Sequelize.STRING(1024),
      allowNull: true,
    });
    await safeAddColumn("events", "venue", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await safeAddColumn("events", "location", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await safeAddColumn("events", "address", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await safeAddColumn("events", "contact_email", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await safeAddColumn("events", "contact_phone", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await safeAddColumn("events", "organizer", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await safeAddColumn("events", "website", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await safeAddColumn("events", "start_date", {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
    await safeAddColumn("events", "end_date", {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
    await safeAddColumn("events", "start_time", {
      type: Sequelize.STRING(50),
      allowNull: true,
      defaultValue: "09:00",
    });
    await safeAddColumn("events", "end_time", {
      type: Sequelize.STRING(50),
      allowNull: true,
      defaultValue: "18:00",
    });
    await safeAddColumn("events", "timezone", {
      type: Sequelize.STRING(100),
      allowNull: false,
      defaultValue: "Africa/Addis_Ababa",
    });
    await safeAddColumn("events", "status", {
      type: Sequelize.STRING(50),
      allowNull: false,
      defaultValue: "PUBLISHED",
    });
    await safeAddColumn("events", "is_company_registration_open", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await safeAddColumn("events", "is_sponsorship_open", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await safeAddColumn("events", "is_visitor_registration_open", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });

    // 2. Create event_days table
    await queryInterface.createTable("event_days", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      day_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      theme: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // 3. Create program_categories table
    await queryInterface.createTable("program_categories", {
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
      icon: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "Calendar",
      },
      color_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "#B88F14",
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // 4. Create event_venues table
    await queryInterface.createTable("event_venues", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      code: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      floor: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      capacity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // 5. Create speakers table
    await queryInterface.createTable("speakers", {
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
        allowNull: true,
      },
      photo_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      job_title: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      organization: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      biography: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      country: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: "Ethiopia",
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      linkedin_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      twitter_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      website_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      expertise_areas: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      category: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "Keynote Speaker",
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "ACTIVE",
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

    // 6. Create event_programs table
    await queryInterface.createTable("event_programs", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      event_day_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "event_days",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      category_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "program_categories",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      venue_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "event_venues",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      short_description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      detailed_description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      start_time: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      end_time: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      stage_or_area: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      responsible_organizer: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      banner_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      publication_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "PUBLISHED",
      },
      conflict_override_notes: {
        type: Sequelize.TEXT,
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

    // 7. Create program_speakers table
    await queryInterface.createTable("program_speakers", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      program_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "event_programs",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      speaker_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "speakers",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      role: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "Presenter",
      },
      topic_title: {
        type: Sequelize.STRING(255),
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

    // 8. Create exhibition_areas table
    await queryInterface.createTable("exhibition_areas", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      code: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      floor: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      capacity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "ACTIVE",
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

    // 9. Create exhibition_slots table
    await queryInterface.createTable("exhibition_slots", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      exhibition_area_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "exhibition_areas",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      slot_code: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      slot_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      dimensions: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: "3m x 3m",
      },
      area_sqm: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 9.0,
      },
      slot_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "Standard Booth",
      },
      price: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0,
      },
      currency: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: "ETB",
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "AVAILABLE",
      },
      grid_x: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      grid_y: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      width: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      height: {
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

    // 10. Create company_exhibition_allocations table
    await queryInterface.createTable("company_exhibition_allocations", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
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
      exhibition_slot_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "exhibition_slots",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      company_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      allocation_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "ALLOCATED",
      },
      allocated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },
      allocated_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      release_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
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

    // 11. Create company_exhibition_profiles table
    await queryInterface.createTable("company_exhibition_profiles", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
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
      company_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      logo_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      cover_image_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      business_category: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      country: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: "Ethiopia",
      },
      website: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      phone: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      social_links: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      publication_status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "APPROVED",
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      qr_code_token: {
        type: Sequelize.STRING(100),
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

    // 12. Create company_promoted_products table
    await queryInterface.createTable("company_promoted_products", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      company_profile_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "company_exhibition_profiles",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      category: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      images: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      specifications: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      promotional_info: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      inquiry_url: {
        type: Sequelize.STRING(1024),
        allowNull: true,
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "APPROVED",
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

    // 13. Create company_event_activities table
    await queryInterface.createTable("company_event_activities", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "events",
          key: "event_id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      company_profile_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "company_exhibition_profiles",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      event_day_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "event_days",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      program_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "event_programs",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      activity_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "PRODUCT_DEMO",
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      start_time: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      end_time: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      location: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "SCHEDULED",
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

    // 14. Add Indexes
    await queryInterface.addIndex("events", ["slug"]).catch(() => {});
    await queryInterface.addIndex("events", ["status"]).catch(() => {});
    await queryInterface.addIndex("event_days", ["event_id", "day_number"]).catch(() => {});
    await queryInterface.addIndex("event_programs", ["event_id", "event_day_id"]).catch(() => {});
    await queryInterface.addIndex("event_programs", ["venue_id"]).catch(() => {});
    await queryInterface.addIndex("program_speakers", ["program_id", "speaker_id"]).catch(() => {});
    await queryInterface.addIndex("exhibition_slots", ["event_id", "slot_code"], { unique: true }).catch(() => {});
    await queryInterface.addIndex("exhibition_slots", ["status"]).catch(() => {});
    await queryInterface.addIndex("company_exhibition_allocations", ["event_id", "registration_id"]).catch(() => {});
    await queryInterface.addIndex("company_exhibition_allocations", ["exhibition_slot_id"]).catch(() => {});
    await queryInterface.addIndex("company_exhibition_profiles", ["event_id", "slug"]).catch(() => {});
    await queryInterface.addIndex("company_promoted_products", ["company_profile_id"]).catch(() => {});
    await queryInterface.addIndex("company_event_activities", ["event_id", "event_day_id"]).catch(() => {});

    // 15. Seed Permissions
    for (const perm of EVENT_PERMISSIONS) {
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
    await queryInterface.dropTable("company_event_activities");
    await queryInterface.dropTable("company_promoted_products");
    await queryInterface.dropTable("company_exhibition_profiles");
    await queryInterface.dropTable("company_exhibition_allocations");
    await queryInterface.dropTable("exhibition_slots");
    await queryInterface.dropTable("exhibition_areas");
    await queryInterface.dropTable("program_speakers");
    await queryInterface.dropTable("event_programs");
    await queryInterface.dropTable("speakers");
    await queryInterface.dropTable("event_venues");
    await queryInterface.dropTable("program_categories");
    await queryInterface.dropTable("event_days");
  },
};

