"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. registration_forms
    await queryInterface.createTable("registration_forms", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      title: {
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
      category: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "General",
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, ACTIVE, ARCHIVED
      },
      current_version_id: {
        type: Sequelize.UUID,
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

    // 2. registration_form_versions
    await queryInterface.createTable("registration_form_versions", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      form_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "registration_forms",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      version_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      schema_definition: {
        type: Sequelize.JSONB,
        allowNull: false,
      },
      changelog: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      published_at: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex(
      "registration_form_versions",
      ["form_id", "version_number"],
      {
        unique: true,
        name: "unique_form_version_number",
      }
    );

    // Add foreign key constraint for registration_forms.current_version_id
    try {
      await queryInterface.addConstraint("registration_forms", {
        fields: ["current_version_id"],
        type: "foreign key",
        name: "fk_registration_forms_current_version",
        references: {
          table: "registration_form_versions",
          field: "id",
        },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      });
    } catch (e) {
      console.warn("Could not add constraint fk_registration_forms_current_version:", e.message);
    }

    // 3. registration_cards
    await queryInterface.createTable("registration_cards", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      short_description: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      detailed_description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      icon: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "ClipboardList",
      },
      image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      badge_text: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      form_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "registration_forms",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      assigned_form_version_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "registration_form_versions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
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
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "DRAFT", // DRAFT, PUBLISHED, UNPUBLISHED, ARCHIVED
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

    // 4. registrations
    await queryInterface.createTable("registrations", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      reference_number: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      registration_card_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "registration_cards",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      form_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "registration_forms",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      form_version_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "registration_form_versions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      version_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "SUBMITTED", // SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, CANCELLED
      },
      applicant_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      applicant_email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      applicant_phone: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      applicant_company: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      reviewed_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "user_id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      reviewed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      submitted_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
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

    await queryInterface.addIndex("registrations", ["registration_card_id"]);
    await queryInterface.addIndex("registrations", ["form_id"]);
    await queryInterface.addIndex("registrations", ["status"]);
    await queryInterface.addIndex("registrations", ["submitted_at"]);

    // 5. registration_responses
    await queryInterface.createTable("registration_responses", {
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
      field_key: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      field_label: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      field_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      section_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      response_value: {
        type: Sequelize.JSONB,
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

    await queryInterface.addIndex(
      "registration_responses",
      ["registration_id", "field_key"],
      {
        name: "idx_reg_responses_reg_field",
      }
    );

    // 6. registration_files
    await queryInterface.createTable("registration_files", {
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
      field_key: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      original_filename: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      stored_filename: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      mime_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      file_size: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      storage_path: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      public_url: {
        type: Sequelize.STRING(500),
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

    await queryInterface.addIndex("registration_files", ["registration_id"]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("registration_files");
    await queryInterface.dropTable("registration_responses");
    await queryInterface.dropTable("registrations");
    await queryInterface.dropTable("registration_cards");
    try {
      await queryInterface.removeConstraint("registration_forms", "fk_registration_forms_current_version");
    } catch (e) {}
    await queryInterface.dropTable("registration_form_versions");
    await queryInterface.dropTable("registration_forms");
  },
};

