"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. registration_event_passes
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
        defaultValue: "VISITOR", // VISITOR, EXHIBITOR, SPEAKER, SPONSOR, VIP, DELEGATE, STAFF
      },
      qr_token: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      badge_reference: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      access_level: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "STANDARD", // STANDARD, ALL_ACCESS, VIP, EXHIBITOR, MEDIA
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "ACTIVE", // ACTIVE, SUSPENDED, REVOKED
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

    await queryInterface.addIndex("registration_event_passes", ["qr_token"], { unique: true });
    await queryInterface.addIndex("registration_event_passes", ["badge_reference"], { unique: true });
    await queryInterface.addIndex("registration_event_passes", ["registration_id", "event_id"]);

    // 2. event_check_ins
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
        defaultValue: "QR", // QR, MANUAL
      },
      check_in_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "CHECK_IN", // CHECK_IN, CHECK_OUT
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

    await queryInterface.addIndex("event_check_ins", ["event_id", "check_in_time"]);
    await queryInterface.addIndex("event_check_ins", ["registration_id"]);
    await queryInterface.addIndex("event_check_ins", ["pass_id"]);

    // 3. b2b_meetings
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
        defaultValue: "PENDING", // PENDING, ACCEPTED, REJECTED, RESCHEDULED, CANCELLED, COMPLETED
      },
      meeting_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      start_time: {
        type: Sequelize.STRING(20),
        allowNull: true, // "10:00"
      },
      end_time: {
        type: Sequelize.STRING(20),
        allowNull: true, // "10:30"
      },
      duration_minutes: {
        type: Sequelize.INTEGER,
        defaultValue: 30,
      },
      location_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "BOOTH", // BOOTH, MEETING_ROOM, BUSINESS_HALL, VIRTUAL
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

    await queryInterface.addIndex("b2b_meetings", ["event_id", "status"]);
    await queryInterface.addIndex("b2b_meetings", ["requester_registration_id"]);
    await queryInterface.addIndex("b2b_meetings", ["target_registration_id"]);
    await queryInterface.addIndex("b2b_meetings", ["meeting_date", "start_time"]);

    // 4. event_notifications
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
        defaultValue: "ANNOUNCEMENT", // REGISTRATION, SPONSORSHIP, EXHIBITION_SLOT, B2B_MEETING, SCHEDULE_CHANGE, ANNOUNCEMENT, SESSION_REMINDER
      },
      priority: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "NORMAL", // LOW, NORMAL, HIGH, URGENT
      },
      channel: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "IN_APP", // IN_APP, EMAIL, SMS, PUSH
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

    await queryInterface.addIndex("event_notifications", ["recipient_user_id", "is_read"]);
    await queryInterface.addIndex("event_notifications", ["event_id", "type"]);

    // 5. user_saved_agendas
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
        allowNull: true, // for anonymous sync
      },
      item_type: {
        type: Sequelize.STRING(50),
        allowNull: false, // PROGRAM, SPEAKER, EXHIBITOR, ACTIVITY, B2B_MEETING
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

    await queryInterface.addIndex("user_saved_agendas", ["event_id", "item_type", "item_id"]);
    await queryInterface.addIndex("user_saved_agendas", ["user_id"]);
    await queryInterface.addIndex("user_saved_agendas", ["client_token"]);

    // 6. Seed Permissions for Advanced Event Ecosystem
    const permissions = [
      { id: "e1000000-0000-0000-0000-000000000001", code: "ATTENDANCE:SCAN", resource: "ATTENDANCE", action: "SCAN", description: "Scan QR codes and passes for check-in" },
      { id: "e1000000-0000-0000-0000-000000000002", code: "ATTENDANCE:CHECK_IN", resource: "ATTENDANCE", action: "CHECK_IN", description: "Perform attendee check-ins and check-outs" },
      { id: "e1000000-0000-0000-0000-000000000003", code: "ATTENDANCE:ANALYTICS", resource: "ATTENDANCE", action: "ANALYTICS", description: "View attendance metrics and gate traffic" },
      { id: "e1000000-0000-0000-0000-000000000004", code: "B2B_MEETINGS:READ", resource: "B2B_MEETINGS", action: "READ", description: "View B2B meeting directory and requests" },
      { id: "e1000000-0000-0000-0000-000000000005", code: "B2B_MEETINGS:WRITE", resource: "B2B_MEETINGS", action: "WRITE", description: "Create and respond to B2B meeting requests" },
      { id: "e1000000-0000-0000-0000-000000000006", code: "B2B_MEETINGS:ADMIN", resource: "B2B_MEETINGS", action: "ADMIN", description: "Manage and moderate all B2B meetings" },
      { id: "e1000000-0000-0000-0000-000000000007", code: "EVENT_ANALYTICS:VIEW", resource: "EVENT_ANALYTICS", action: "VIEW", description: "View unified event analytics and reports" },
      { id: "e1000000-0000-0000-0000-000000000008", code: "EVENT_ANALYTICS:EXPORT", resource: "EVENT_ANALYTICS", action: "EXPORT", description: "Export event reports to CSV/Excel" },
      { id: "e1000000-0000-0000-0000-000000000009", code: "EVENT_NOTIFICATIONS:MANAGE", resource: "EVENT_NOTIFICATIONS", action: "MANAGE", description: "Send announcements and manage notifications" },
    ];

    for (const perm of permissions) {
      await queryInterface.rawSelect("permissions", {
        where: { code: perm.code },
      }, ["id"]).then(async (exists) => {
        if (!exists) {
          await queryInterface.bulkInsert("permissions", [{
            id: perm.id,
            code: perm.code,
            resource: perm.resource,
            action: perm.action,
            description: perm.description,
            created_at: new Date(),
            updated_at: new Date(),
          }]);
        }
      });
    }

    // Assign to System Administrator role
    const adminRole = await queryInterface.rawSelect("roles", {
      where: { code: "SYS_ADMIN" },
    }, ["id"]);

    if (adminRole) {
      for (const perm of permissions) {
        const permId = await queryInterface.rawSelect("permissions", {
          where: { code: perm.code },
        }, ["id"]);

        if (permId) {
          const rolePermExists = await queryInterface.rawSelect("role_permissions", {
            where: { role_id: adminRole, permission_id: permId },
          }, ["id"]);

          if (!rolePermExists) {
            await queryInterface.bulkInsert("role_permissions", [{
              id: Sequelize.fn("gen_random_uuid"),
              role_id: adminRole,
              permission_id: permId,
              created_at: new Date(),
              updated_at: new Date(),
            }]);
          }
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

