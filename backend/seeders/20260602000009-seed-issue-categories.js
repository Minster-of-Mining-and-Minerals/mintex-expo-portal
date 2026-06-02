"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const DEFAULT_CATEGORIES = [
  { code: "SYSTEM_ACCESS", name: "System Access", sort_order: 1 },
  { code: "ACCOUNT_ISSUE", name: "Account Issue", sort_order: 2 },
  { code: "DATA_CORRECTION", name: "Data Correction", sort_order: 3 },
  { code: "SERVICE_REQUEST", name: "Service Request", sort_order: 4 },
  { code: "TECHNICAL_SUPPORT", name: "Technical Support", sort_order: 5 },
  { code: "OTHER", name: "Other", sort_order: 6 },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const category of DEFAULT_CATEGORIES) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT issue_category_id FROM issue_categories WHERE code = :code LIMIT 1`,
        { replacements: { code: category.code }, type: QueryTypes.SELECT }
      );
      if (existing?.issue_category_id) continue;

      await queryInterface.bulkInsert("issue_categories", [
        {
          issue_category_id: uuidv4(),
          name: category.name,
          code: category.code,
          description: `${category.name} issues`,
          is_active: true,
          sort_order: category.sort_order,
          created_by: null,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "issue_categories",
      { code: DEFAULT_CATEGORIES.map((c) => c.code) },
      {}
    );
  },
};
