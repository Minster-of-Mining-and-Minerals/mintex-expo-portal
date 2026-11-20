"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const rawTables = await queryInterface.showAllTables();
    const tableList = (Array.isArray(rawTables) ? rawTables : []).map((t) =>
      typeof t === "string" ? t.toLowerCase() : (t.tableName || "").toLowerCase()
    );
    const hasTable = (name) => tableList.includes(name.toLowerCase());

    const safeAddIndex = async (table, fields, options) => {
      try {
        await queryInterface.addIndex(table, fields, options);
      } catch (e) {
        // index may already exist
      }
    };

    // 1. Add qr_token_hash to registration_event_passes if not exists
    if (hasTable("registration_event_passes")) {
      const tableInfo = await queryInterface.describeTable("registration_event_passes");
      if (!tableInfo.qr_token_hash) {
        await queryInterface.addColumn("registration_event_passes", "qr_token_hash", {
          type: Sequelize.STRING(64),
          allowNull: true,
        });
        await safeAddIndex("registration_event_passes", ["qr_token_hash"]);
      }
    }

    // 2. sponsor_benefit_fulfillments
    if (!hasTable("sponsor_benefit_fulfillments")) {
      await queryInterface.createTable("sponsor_benefit_fulfillments", {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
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
        sponsor_name: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        benefit_name: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        benefit_category: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "BRANDING",
        },
        assigned_to_user_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "users",
            key: "user_id",
          },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        deadline_date: {
          type: Sequelize.DATEONLY,
          allowNull: true,
        },
        status: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "PENDING",
        },
        evidence_url: {
          type: Sequelize.STRING(500),
          allowNull: true,
        },
        evidence_notes: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        verified_by_user_id: {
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
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        created_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
        updated_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
      });

      await safeAddIndex("sponsor_benefit_fulfillments", ["event_id", "status"]);
      await safeAddIndex("sponsor_benefit_fulfillments", ["registration_id"]);
      await safeAddIndex("sponsor_benefit_fulfillments", ["assigned_to_user_id"]);
    }

    // 3. event_feedbacks
    if (!hasTable("event_feedbacks")) {
      await queryInterface.createTable("event_feedbacks", {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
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
        feedback_type: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "ATTENDEE",
        },
        session_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "event_programs",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        registration_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "registrations",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        rating_overall: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 5,
        },
        rating_registration: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        rating_venue: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        rating_organization: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        rating_content: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        rating_networking: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        comments: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        suggestions: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        submitted_by_name: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        submitted_by_email: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        ip_address: {
          type: Sequelize.STRING(100),
          allowNull: true,
        },
        created_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
        updated_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
      });

      await safeAddIndex("event_feedbacks", ["event_id", "feedback_type"]);
      await safeAddIndex("event_feedbacks", ["session_id"]);
      await safeAddIndex("event_feedbacks", ["registration_id"]);
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("event_feedbacks");
    await queryInterface.dropTable("sponsor_benefit_fulfillments");
    const tableInfo = await queryInterface.describeTable("registration_event_passes");
    if (tableInfo.qr_token_hash) {
      await queryInterface.removeColumn("registration_event_passes", "qr_token_hash");
    }
  },
};
