"use strict";

const { Op } = require("sequelize");
const { getDescendantStructureIds } = require("../structureTree");

/**
 * Structure ids the manager may assign users to (their structure + descendants).
 */
async function getManagerSectorStructureIds(managerStructureId) {
  if (!managerStructureId) return [];
  return getDescendantStructureIds(managerStructureId);
}

async function isStructureInManagerSector(managerStructureId, targetStructureId) {
  if (!managerStructureId || !targetStructureId) return false;
  const sectorIds = await getManagerSectorStructureIds(managerStructureId);
  return sectorIds.includes(targetStructureId);
}

function sectorStructureWhere(managerStructureId) {
  return getManagerSectorStructureIds(managerStructureId).then((ids) => ({
    structure_id: { [Op.in]: ids.length ? ids : [managerStructureId] },
  }));
}

module.exports = {
  getManagerSectorStructureIds,
  isStructureInManagerSector,
  sectorStructureWhere,
};
