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
        // Index may already exist or was created with unique constraint
      }
    };

    // 1. registration_event_passes
    if (!hasTable("registration_event_passes")) {
      await queryInterface.createTable("registration_event_passes", {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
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
        participant_category: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "VISITOR",
        },
        qr_token: {
          type: Sequelize.STRING(100),
          allowNull: false,
        },
        badge_reference: {
          type: Sequelize.STRING(50),
          allowNull: false,
        },
        access_level: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "STANDARD",
        },
        status: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "ACTIVE",
        },
        issued_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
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

      await safeAddIndex("registration_event_passes", ["qr_token"], { unique: true });
      await safeAddIndex("registration_event_passes", ["badge_reference"], { unique: true });
      await safeAddIndex("registration_event_passes", ["registration_id", "event_id"]);
    }

    // 2. event_check_ins
    if (!hasTable("event_check_ins")) {
      await queryInterface.createTable("event_check_ins", {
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
        pass_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "registration_event_passes",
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
        scanned_by: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "users",
            key: "user_id",
          },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        entrance_name: {
          type: Sequelize.STRING(100),
          allowNull: false,
          defaultValue: "Main Entrance",
        },
        scan_method: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "QR",
        },
        check_in_type: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "CHECK_IN",
        },
        check_in_time: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.NOW,
        },
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        device_info: {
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

      await safeAddIndex("event_check_ins", ["event_id", "check_in_time"]);
      await safeAddIndex("event_check_ins", ["registration_id"]);
      await safeAddIndex("event_check_ins", ["pass_id"]);
    }

    // 3. b2b_meetings
    if (!hasTable("b2b_meetings")) {
      await queryInterface.createTable("b2b_meetings", {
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
        requester_registration_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: "registrations",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        requester_company_name: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        requester_contact_name: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        requester_email: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        target_registration_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: "registrations",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        target_company_name: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        target_contact_name: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        target_email: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        title: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        purpose: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        status: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "PENDING",
        },
        meeting_date: {
          type: Sequelize.DATEONLY,
          allowNull: true,
        },
        start_time: {
          type: Sequelize.STRING(20),
          allowNull: true,
        },
        end_time: {
          type: Sequelize.STRING(20),
          allowNull: true,
        },
        duration_minutes: {
          type: Sequelize.INTEGER,
          defaultValue: 30,
        },
        location_type: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "BOOTH",
        },
        location_details: {
          type: Sequelize.STRING(255),
          allowNull: true,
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
        slot_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "exhibition_slots",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        response_notes: {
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

      await safeAddIndex("b2b_meetings", ["event_id", "status"]);
      await safeAddIndex("b2b_meetings", ["requester_registration_id"]);
      await safeAddIndex("b2b_meetings", ["target_registration_id"]);
      await safeAddIndex("b2b_meetings", ["meeting_date", "start_time"]);
    }

    // 4. event_notifications
    if (!hasTable("event_notifications")) {
      await queryInterface.createTable("event_notifications", {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
        },
        event_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "events",
            key: "event_id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        recipient_user_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "users",
            key: "user_id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        recipient_email: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        recipient_phone: {
          type: Sequelize.STRING(50),
          allowNull: true,
        },
        title: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        message: {
          type: Sequelize.TEXT,
          allowNull: false,
        },
        type: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: "ANNOUNCEMENT",
        },
        priority: {
          type: Sequelize.STRING(20),
          allowNull: false,
          defaultValue: "NORMAL",
        },
        channel: {
          type: Sequelize.STRING(20),
          allowNull: false,
          defaultValue: "IN_APP",
        },
        reference_id: {
          type: Sequelize.STRING(100),
          allowNull: true,
        },
        reference_type: {
          type: Sequelize.STRING(50),
          allowNull: true,
        },
        is_read: {
          type: Sequelize.BOOLEAN,
          defaultValue: false,
        },
        read_at: {
          type: Sequelize.DATE,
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

      await safeAddIndex("event_notifications", ["recipient_user_id", "is_read"]);
      await safeAddIndex("event_notifications", ["event_id", "type"]);
    }

    // 5. user_saved_agendas
    if (!hasTable("user_saved_agendas")) {
      await queryInterface.createTable("user_saved_agendas", {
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
        user_id: {
          type: Sequelize.UUID,
          allowNull: true,
          references: {
            model: "users",
            key: "user_id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        client_token: {
          type: Sequelize.STRING(100),
          allowNull: true,
        },
        item_type: {
          type: Sequelize.STRING(50),
          allowNull: false,
        },
        item_id: {
          type: Sequelize.STRING(100),
          allowNull: false,
        },
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        has_reminder: {
          type: Sequelize.BOOLEAN,
          defaultValue: true,
        },
        reminder_minutes_before: {
          type: Sequelize.INTEGER,
          defaultValue: 60,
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

      await safeAddIndex("user_saved_agendas", ["event_id", "item_type", "item_id"]);
      await safeAddIndex("user_saved_agendas", ["user_id"]);
      await safeAddIndex("user_saved_agendas", ["client_token"]);
    }

    // 6. Seed Permissions for Advanced Event Ecosystem
    const permissions = [
      { id: "e1000000-0000-0000-0000-000000000001", resource: "ATTENDANCE", action: "SCAN" },
      { id: "e1000000-0000-0000-0000-000000000002", resource: "ATTENDANCE", action: "CHECK_IN" },
      { id: "e1000000-0000-0000-0000-000000000003", resource: "ATTENDANCE", action: "ANALYTICS" },
      { id: "e1000000-0000-0000-0000-000000000004", resource: "B2B_MEETINGS", action: "READ" },
      { id: "e1000000-0000-0000-0000-000000000005", resource: "B2B_MEETINGS", action: "WRITE" },
      { id: "e1000000-0000-0000-0000-000000000006", resource: "B2B_MEETINGS", action: "ADMIN" },
      { id: "e1000000-0000-0000-0000-000000000007", resource: "EVENT_ANALYTICS", action: "VIEW" },
      { id: "e1000000-0000-0000-0000-000000000008", resource: "EVENT_ANALYTICS", action: "EXPORT" },
      { id: "e1000000-0000-0000-0000-000000000009", resource: "EVENT_NOTIFICATIONS", action: "MANAGE" },
      { id: "e1000000-0000-0000-0000-000000000010", resource: "EVENT_OPERATIONS", action: "READ" },
      { id: "e1000000-0000-0000-0000-000000000011", resource: "SPONSORSHIP_FULFILLMENT", action: "READ" },
      { id: "e1000000-0000-0000-0000-000000000012", resource: "SPONSORSHIP_FULFILLMENT", action: "WRITE" },
      { id: "e1000000-0000-0000-0000-000000000013", resource: "FEEDBACK", action: "READ" },
      { id: "e1000000-0000-0000-0000-000000000014", resource: "FEEDBACK", action: "WRITE" },
      { id: "e1000000-0000-0000-0000-000000000015", resource: "FEEDBACK", action: "EXPORT" },
    ];

    const superAdminRole = await queryInterface.rawSelect("roles", {
      where: { name: "Super Admin" },
    }, ["role_id"]);

    for (const perm of permissions) {
      let permId = await queryInterface.rawSelect("permissions", {
        where: { resource: perm.resource, action: perm.action },
      }, ["permission_id"]);

      if (!permId) {
        permId = perm.id;
        try {
          await queryInterface.bulkInsert("permissions", [{
            permission_id: permId,
            resource: perm.resource,
            action: perm.action,
            is_active: true,
            created_at: new Date(),
            updated_at: new Date(),
          }]);
        } catch (e) {}
      }

      if (superAdminRole && permId) {
        const rolePermExists = await queryInterface.rawSelect("role_permissions", {
          where: { role_id: superAdminRole, permission_id: permId },
        }, ["role_permission_id"]);

        if (!rolePermExists) {
          try {
            await queryInterface.bulkInsert("role_permissions", [{
              role_permission_id: Sequelize.fn("gen_random_uuid"),
              role_id: superAdminRole,
              permission_id: permId,
              is_active: true,
              created_at: new Date(),
              updated_at: new Date(),
            }]);
          } catch (e) {}
        }
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("user_saved_agendas");
    await queryInterface.dropTable("event_notifications");
    await queryInterface.dropTable("b2b_meetings");
    await queryInterface.dropTable("event_check_ins");
    await queryInterface.dropTable("registration_event_passes");
  },
};
