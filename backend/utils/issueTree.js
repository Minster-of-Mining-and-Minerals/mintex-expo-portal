"use strict";

const { Department, Structure } = require("../models");

async function loadDepartmentsForStructure(structureId) {
  return Department.findAll({
    where: { structure_id: structureId, is_active: true },
    attributes: ["department_id", "parent_id", "structure_id", "name", "level"],
  });
}

async function loadAllStructures() {
  return Structure.findAll({
    attributes: ["structure_id", "parent_id", "name", "level"],
  });
}

function getParentDepartmentId(departmentId, departments) {
  const dept = departments.find((d) => d.department_id === departmentId);
  return dept?.parent_id || null;
}

function getRootDepartment(departments) {
  return departments.find((d) => !d.parent_id) || null;
}

function isChildDepartment(parentId, childId, departments) {
  let current = departments.find((d) => d.department_id === childId);
  while (current?.parent_id) {
    if (current.parent_id === parentId) return true;
    current = departments.find((d) => d.department_id === current.parent_id);
  }
  return false;
}

function getParentStructureId(structureId, structures) {
  const s = structures.find((x) => x.structure_id === structureId);
  return s?.parent_id || null;
}

function getRootStructure(structures) {
  return structures.find((s) => !s.parent_id) || null;
}

/**
 * Walk up department parents within a structure; returns null at top dept.
 */
function getParentDepartment(departmentId, departments) {
  const parentId = getParentDepartmentId(departmentId, departments);
  if (!parentId) return null;
  return departments.find((d) => d.department_id === parentId) || null;
}

/**
 * Top department (root) in structure.
 */
function getTopDepartment(departments) {
  return getRootDepartment(departments);
}

/**
 * Parent structure node.
 */
function getParentStructure(structureId, structures) {
  const parentId = getParentStructureId(structureId, structures);
  if (!parentId) return null;
  return structures.find((s) => s.structure_id === parentId) || null;
}

/**
 * Root structure (central office).
 */
function getTopStructure(structures) {
  return getRootStructure(structures);
}

/**
 * Skip N parent department levels from current.
 */
function skipDepartmentLevels(departmentId, departments, levelsToSkip) {
  let currentId = departmentId;
  let skipped = 0;
  while (skipped < levelsToSkip) {
    const parentId = getParentDepartmentId(currentId, departments);
    if (!parentId) break;
    currentId = parentId;
    skipped += 1;
  }
  const dept = departments.find((d) => d.department_id === currentId);
  return dept || null;
}

module.exports = {
  loadDepartmentsForStructure,
  loadAllStructures,
  getParentDepartmentId,
  getParentDepartment,
  getTopDepartment,
  getParentStructure,
  getTopStructure,
  isChildDepartment,
  getParentStructureId,
  skipDepartmentLevels,
};
