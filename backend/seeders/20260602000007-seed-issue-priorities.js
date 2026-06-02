"use strict";

const { v4: uuidv4 } = require("uuid");
const { QueryTypes } = require("sequelize");

const DEFAULT_PRIORITIES = [
  {
    code: "LOW",
    name: "Low",
    color: "#22c55e",
    escalation_mode: "NORMAL_FLOW",
    sort_order: 1,
    sla_hours: 168,
    auto_escalate_enabled: false,
    reopen_after_value: 7,
    reopen_after_unit: "DAY",
  },
  {
    code: "MEDIUM",
    name: "Medium",
    color: "#3b82f6",
    escalation_mode: "DIRECT_TO_PARENT",
    max_department_levels_to_skip: 1,
    sort_order: 2,
    sla_hours: 48,
    auto_escalate_enabled: true,
    auto_escalate_after_hours: 24,
    reopen_after_value: 3,
    reopen_after_unit: "DAY",
  },
  {
    code: "HIGH",
    name: "High",
    color: "#f59e0b",
    escalation_mode: "DIRECT_TO_TOP_DEPARTMENT",
    sort_order: 3,
    sla_hours: 24,
    auto_escalate_enabled: true,
    auto_escalate_after_hours: 8,
    require_top_department_review: true,
    reopen_after_value: 1,
    reopen_after_unit: "DAY",
  },
  {
    code: "CRITICAL",
    name: "Critical",
    color: "#ef4444",
    escalation_mode: "DIRECT_TO_TOP_STRUCTURE",
    sort_order: 4,
    sla_hours: 8,
    auto_escalate_enabled: true,
    auto_escalate_after_hours: 2,
    require_structure_admin_approval: true,
    reopen_after_value: 24,
    reopen_after_unit: "HOUR",
  },
  {
    code: "EMERGENCY",
    name: "Emergency",
    color: "#7c3aed",
    escalation_mode: "DIRECT_TO_TOP_STRUCTURE",
    sort_order: 5,
    sla_hours: 2,
    auto_escalate_enabled: true,
    auto_escalate_after_hours: 1,
    require_approval_before_close: true,
    require_structure_admin_approval: true,
    reopen_after_value: 1,
    reopen_after_unit: "HOUR",
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const p of DEFAULT_PRIORITIES) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT priority_id FROM issue_priorities WHERE code = :code LIMIT 1`,
        { replacements: { code: p.code }, type: QueryTypes.SELECT }
      );
      if (existing) continue;

      await queryInterface.bulkInsert("issue_priorities", [
        {
          priority_id: uuidv4(),
          name: p.name,
          code: p.code,
          color: p.color,
          description: `${p.name} priority`,
          escalation_mode: p.escalation_mode,
          auto_escalate_enabled: p.auto_escalate_enabled || false,
          target_structure_id: null,
          target_department_id: null,
          max_department_levels_to_skip: p.max_department_levels_to_skip || 0,
          max_structure_levels_to_skip: 0,
          sla_hours: p.sla_hours || null,
          auto_escalate_after_hours: p.auto_escalate_after_hours || null,
          require_approval_before_close: p.require_approval_before_close || false,
          require_top_department_review: p.require_top_department_review || false,
          require_structure_admin_approval:
            p.require_structure_admin_approval || false,
          reopen_after_value: p.reopen_after_value ?? null,
          reopen_after_unit: p.reopen_after_unit ?? null,
          is_active: true,
          sort_order: p.sort_order,
          created_by: null,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      "issue_priorities",
      { code: DEFAULT_PRIORITIES.map((p) => p.code) },
      {}
    );
  },
};
