"use strict";

const { v4: uuidv4 } = require("uuid");
const { Structure } = require("../../models");
const { capitalizeStructureName, normalizeKey } = require("./normalizeRow");
const { findChildUnderCentral } = require("./resolveStructure");

/**
 * @param {object} params
 * @param {import('./config/datasets').AttendanceDatasetConfig} params.dataset
 * @param {Array<{ structure_id: string, name: string, parent_id?: string|null, level?: number }>} params.structures
 * @param {{ structure_id: string, name: string, parent_id?: string|null, level?: number }|null} params.centralStructure
 * @param {boolean} params.dryRun
 * @param {{ created: number, warnings: Array<{ reason: string }> }} params.stats
 */
async function ensureChildStructuresForRows({
  dataset,
  structures,
  centralStructure,
  rows,
  dryRun,
  stats,
}) {
  if (!dataset.autoCreateChildStructures || !centralStructure) {
    return structures;
  }

  const labels = [
    ...new Set(
      rows
        .filter((row) => !row.error && row.structure)
        .map((row) => normalizeKey(row.structure))
    ),
  ];

  const existingKeys = new Set(structures.map((s) => normalizeKey(s.name)));
  let created = 0;

  for (const label of labels) {
    if (
      ["ldab", "central", "centeral"].includes(label) ||
      existingKeys.has(label) ||
      findChildUnderCentral(structures, centralStructure.structure_id, label)
    ) {
      continue;
    }

    const displayName = capitalizeStructureName(label);
    const displayKey = normalizeKey(displayName);
    if (existingKeys.has(displayKey)) continue;

    if (dryRun) {
      stats.warnings.push({
        reason: `[dry-run] would CREATE child structure "${displayName}" under "${centralStructure.name}"`,
      });
      structures.push({
        structure_id: `dry-run-${displayKey}`,
        name: displayName,
        parent_id: centralStructure.structure_id,
        level: (centralStructure.level || 1) + 1,
      });
      existingKeys.add(displayKey);
      created += 1;
      continue;
    }

    const child = await Structure.create({
      structure_id: uuidv4(),
      name: displayName,
      parent_id: centralStructure.structure_id,
      level: (centralStructure.level || 1) + 1,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    structures.push(child.toJSON());
    existingKeys.add(displayKey);
    created += 1;
    stats.warnings.push({
      reason: `Created child structure "${displayName}" under "${centralStructure.name}"`,
    });
  }

  stats.structuresCreated = (stats.structuresCreated || 0) + created;
  return structures;
}

module.exports = {
  ensureChildStructuresForRows,
};
