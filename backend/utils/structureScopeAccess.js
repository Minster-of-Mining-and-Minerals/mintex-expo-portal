"use strict";

const { Op } = require("sequelize");
const { getDescendantStructureIds } = require("./structureTree");

function isGlobalStructureUser(user) {
  return !user?.structure_id;
}

async function getAllowedStructureIds(user) {
  if (isGlobalStructureUser(user)) return null;
  return getDescendantStructureIds(user.structure_id);
}

async function assertStructureInScope(structureId, user) {
  if (!structureId || isGlobalStructureUser(user)) return;

  const allowedIds = await getAllowedStructureIds(user);
  if (!allowedIds.includes(String(structureId))) {
    const err = new Error(
      "You may only access structures within your structure and its child structures."
    );
    err.status = 403;
    throw err;
  }
}

async function assertUserStructureInScope(targetStructureId, user) {
  if (isGlobalStructureUser(user)) return;
  if (!targetStructureId) {
    const err = new Error("You may only access users within your structure tree.");
    err.status = 403;
    throw err;
  }
  await assertStructureInScope(targetStructureId, user);
}

/**
 * Restrict user list queries to the caller's structure subtree.
 */
async function applyUserListScope(whereClause, query, user) {
  if (isGlobalStructureUser(user)) {
    return whereClause;
  }

  const allowedIds = await getAllowedStructureIds(user);
  const explicitId =
    query?.structure_id && String(query.structure_id).trim()
      ? String(query.structure_id).trim()
      : null;

  if (explicitId) {
    if (!allowedIds.includes(explicitId)) {
      const err = new Error(
        "You may only view users within your structure and its child structures."
      );
      err.status = 403;
      throw err;
    }
    whereClause.structure_id = explicitId;
    return whereClause;
  }

  whereClause.structure_id = { [Op.in]: allowedIds };
  return whereClause;
}

/**
 * Restrict structure list queries to the caller's structure subtree.
 */
async function applyStructureListScope(where, query, user) {
  if (isGlobalStructureUser(user)) {
    if (query?.parent_id) {
      const structureIds = await getDescendantStructureIds(String(query.parent_id).trim());
      where.structure_id = { [Op.in]: structureIds };
    }
    return where;
  }

  const allowedIds = await getAllowedStructureIds(user);
  let rootId = user.structure_id;

  if (query?.parent_id && String(query.parent_id).trim()) {
    const parentId = String(query.parent_id).trim();
    if (!allowedIds.includes(parentId)) {
      const err = new Error(
        "You may only view structures within your structure and its child structures."
      );
      err.status = 403;
      throw err;
    }
    rootId = parentId;
  }

  const visibleIds = await getDescendantStructureIds(rootId);
  const scopedIds = visibleIds.filter((id) => allowedIds.includes(id));
  where.structure_id = {
    [Op.in]: scopedIds.length ? scopedIds : [user.structure_id],
  };
  return where;
}

module.exports = {
  isGlobalStructureUser,
  getAllowedStructureIds,
  assertStructureInScope,
  assertUserStructureInScope,
  applyUserListScope,
  applyStructureListScope,
};
