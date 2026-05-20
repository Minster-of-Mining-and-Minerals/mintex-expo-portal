"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const DEFAULT_ITEMS = [
  { text: "Use a clear, specific title that summarizes the problem." },
  {
    text: "Describe what happened, when it occurred, and who is affected.",
  },
  { text: "State the action you need from the assigned team." },
  {
    text: "Select the appropriate priority level.",
    sub: [
      "Critical — System down or major blocker.",
      "High — Major functionality broken.",
      "Medium — Partial impact on operations.",
      "Low — Minor or cosmetic issue.",
    ],
  },
  { text: "Attach screenshots, logs, or documents when helpful." },
];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const [existing] = await sequelize.query(
      `SELECT guideline_id FROM issue_reporting_guidelines LIMIT 1`,
      { type: QueryTypes.SELECT }
    );
    if (existing?.guideline_id) return;

    const now = new Date();
    await queryInterface.bulkInsert("issue_reporting_guidelines", [
      {
        guideline_id: uuidv4(),
        title: "Issue reporting guidelines",
        intro: "Follow these points to help us resolve your issue faster.",
        items: JSON.stringify(DEFAULT_ITEMS),
        sort_order: 0,
        is_active: true,
        created_by: null,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("issue_reporting_guidelines", null, {});
  },
};
