"use strict";

const { Department } = require("../models");

/**
 * Returns department ids for a subtree within one structure (root + descendants).
 */
async function getDescendantDepartmentIds(rootDepartmentId, structureId) {
  const all = await Department.findAll({
    where: { structure_id: structureId },
    attributes: ["department_id", "parent_id"],
  });

  const getDescendants = (parentId, list) => {
    let results = [parentId];
    list.forEach((d) => {
      if (d.parent_id === parentId) {
        results = results.concat(getDescendants(d.department_id, list));
      }
    });
    return results;
  };

  const root = all.find((d) => d.department_id === rootDepartmentId);
  if (!root) return [rootDepartmentId];
  return getDescendants(rootDepartmentId, all);
}

/**
 * True if candidateParentId is the node itself or any of its descendants.
 */
async function isDepartmentAncestorOrSelf(
  departmentId,
  candidateParentId,
  structureId
) {
  if (!candidateParentId) return false;
  if (departmentId === candidateParentId) return true;
  const descendants = await getDescendantDepartmentIds(departmentId, structureId);
  return descendants.includes(candidateParentId);
}

module.exports = {
  getDescendantDepartmentIds,
  isDepartmentAncestorOrSelf,
};
