"use strict";

const { addHoursUtc } = require("./datetime");

const {
  loadDepartmentsForStructure,
  loadAllStructures,
  getParentDepartment,
  getTopDepartment,
  getParentStructure,
  getTopStructure,
  isChildDepartment,
  skipDepartmentLevels,
} = require("./issueTree");

const TERMINAL_STATUSES = ["RESOLVED", "CLOSED"];

function buildPrioritySnapshot(priority) {
  if (!priority) return null;
  const plain = priority.get ? priority.get({ plain: true }) : priority;
  return {
    priority_id: plain.priority_id,
    code: plain.code,
    name: plain.name,
    escalation_mode: plain.escalation_mode,
    auto_escalate_enabled: plain.auto_escalate_enabled,
    target_structure_id: plain.target_structure_id,
    target_department_id: plain.target_department_id,
    max_department_levels_to_skip: plain.max_department_levels_to_skip,
    max_structure_levels_to_skip: plain.max_structure_levels_to_skip,
    sla_hours: plain.sla_hours,
    auto_escalate_after_hours: plain.auto_escalate_after_hours,
    require_approval_before_close: plain.require_approval_before_close,
    require_top_department_review: plain.require_top_department_review,
    require_structure_admin_approval: plain.require_structure_admin_approval,
    reopen_after_value: plain.reopen_after_value,
    reopen_after_unit: plain.reopen_after_unit,
    captured_at: new Date().toISOString(),
  };
}

function calculateSlaDueAt(priority) {
  if (!priority?.sla_hours) return null;
  return addHoursUtc(new Date(), Number(priority.sla_hours));
}

/**
 * Compute next upward escalation target from current assignment.
 */
async function calculateUpwardTarget(issue, prioritySnapshot) {
  const structureId = issue.current_assigned_structure_id;
  const departmentId = issue.current_assigned_department_id;
  const departments = await loadDepartmentsForStructure(structureId);
  const structures = await loadAllStructures();
  const mode = prioritySnapshot?.escalation_mode || "NORMAL_FLOW";

  if (mode === "DIRECT_TO_SPECIFIC_DEPARTMENT" && prioritySnapshot?.target_department_id) {
    const target = departments.find(
      (d) => d.department_id === prioritySnapshot.target_department_id
    );
    if (target) {
      return {
        to_department_id: target.department_id,
        to_structure_id: target.structure_id,
        cross_structure: target.structure_id !== structureId,
      };
    }
  }

  if (mode === "DIRECT_TO_SPECIFIC_STRUCTURE" && prioritySnapshot?.target_structure_id) {
    const topDept = await loadDepartmentsForStructure(prioritySnapshot.target_structure_id);
    const root = getTopDepartment(topDept);
    return {
      to_department_id: root?.department_id || null,
      to_structure_id: prioritySnapshot.target_structure_id,
      cross_structure: true,
    };
  }

  if (mode === "DIRECT_TO_TOP_DEPARTMENT") {
    const top = getTopDepartment(departments);
    if (top && top.department_id !== departmentId) {
      return {
        to_department_id: top.department_id,
        to_structure_id: structureId,
        cross_structure: false,
      };
    }
  }

  if (mode === "DIRECT_TO_TOP_STRUCTURE") {
    const topStruct = getTopStructure(structures);
    const topDept = await loadDepartmentsForStructure(topStruct.structure_id);
    const root = getTopDepartment(topDept);
    return {
      to_department_id: root?.department_id || null,
      to_structure_id: topStruct.structure_id,
      cross_structure: topStruct.structure_id !== structureId,
    };
  }

  const skipLevels = Number(prioritySnapshot?.max_department_levels_to_skip || 0);
  if (skipLevels > 0 && mode !== "DIRECT_TO_PARENT") {
    const skipped = skipDepartmentLevels(departmentId, departments, skipLevels);
    if (skipped && skipped.department_id !== departmentId) {
      return {
        to_department_id: skipped.department_id,
        to_structure_id: structureId,
        cross_structure: false,
      };
    }
  }

  const parentDept = getParentDepartment(departmentId, departments);
  if (parentDept) {
    return {
      to_department_id: parentDept.department_id,
      to_structure_id: structureId,
      cross_structure: false,
    };
  }

  const parentStruct = getParentStructure(structureId, structures);
  if (parentStruct) {
    const parentDepts = await loadDepartmentsForStructure(parentStruct.structure_id);
    const root = getTopDepartment(parentDepts);
    return {
      to_department_id: root?.department_id || null,
      to_structure_id: parentStruct.structure_id,
      cross_structure: true,
    };
  }

  return null;
}

/**
 * Downward assign to a child department.
 */
async function validateDownwardTarget(fromDepartmentId, toDepartmentId, structureId) {
  const departments = await loadDepartmentsForStructure(structureId);
  const target = departments.find((d) => d.department_id === toDepartmentId);
  if (!target) {
    const err = new Error("Target department not found in structure.");
    err.status = 400;
    throw err;
  }
  if (!isChildDepartment(fromDepartmentId, toDepartmentId, departments)) {
    const err = new Error("Can only assign downward to a child department.");
    err.status = 400;
    throw err;
  }
  return target;
}

/**
 * Simulate full escalation path for preview (max 20 steps).
 */
async function simulateEscalationPath(issue, prioritySnapshot) {
  const path = [];
  let simulated = {
    current_assigned_structure_id: issue.current_assigned_structure_id,
    current_assigned_department_id: issue.current_assigned_department_id,
  };
  for (let i = 0; i < 20; i += 1) {
    const next = await calculateUpwardTarget(simulated, prioritySnapshot);
    if (!next?.to_structure_id) break;
    path.push(next);
    simulated = {
      current_assigned_structure_id: next.to_structure_id,
      current_assigned_department_id: next.to_department_id,
    };
    if (
      next.to_department_id === simulated.current_assigned_department_id &&
      !next.cross_structure
    ) {
      break;
    }
  }
  return path;
}

module.exports = {
  TERMINAL_STATUSES,
  buildPrioritySnapshot,
  calculateSlaDueAt,
  calculateUpwardTarget,
  validateDownwardTarget,
  simulateEscalationPath,
};
