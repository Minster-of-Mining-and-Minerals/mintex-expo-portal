"use strict";

const { v4: uuidv4 } = require("uuid");

const CATEGORIES = [
  { name: "Delivery", description: "Delivery-related absence", sort_order: 1 },
  { name: "Sickness", description: "Illness or medical absence", sort_order: 2 },
  {
    name: "Job Related",
    description: "Work-related duties preventing attendance",
    sort_order: 3,
  },
  { name: "Emergency", description: "Urgent personal emergency", sort_order: 4 },
  { name: "Travel", description: "Travel preventing attendance", sort_order: 5 },
  { name: "Other", description: "Other justified absence", sort_order: 6 },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const rows = CATEGORIES.map((c) => ({
      category_id: uuidv4(), // explicit ids for idempotent re-runs via name unique
      name: c.name,
      description: c.description,
      sort_order: c.sort_order,
      is_active: true,
      created_at: now,
      updated_at: now,
    }));

    for (const row of rows) {
      try {
        await queryInterface.bulkInsert(
          "attendance_permission_categories",
          [row],
          { ignoreDuplicates: true }
        );
      } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") continue;
        throw error;
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("attendance_permission_categories", {
      name: CATEGORIES.map((c) => c.name),
    });
  },
};
