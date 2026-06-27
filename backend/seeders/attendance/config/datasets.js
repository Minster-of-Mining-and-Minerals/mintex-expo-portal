"use strict";

const path = require("path");

const SCRIPTS_DIR = path.join(__dirname, "..", "..", "..", "scripts");

/** @typedef {'central'|'sectors'} AttendanceDatasetKey */

/**
 * @typedef {object} AttendanceDatasetConfig
 * @property {AttendanceDatasetKey} key
 * @property {string} label
 * @property {string} file
 * @property {'MALE'|'FEMALE'|null} defaultGender
 * @property {boolean} autoCreateChildStructures
 * @property {boolean} respectCentralEmailWins
 */

/** @type {Record<AttendanceDatasetKey, AttendanceDatasetConfig>} */
const DATASETS = {
  central: {
    key: "central",
    label: "Central (LDAB)",
    file: path.join(SCRIPTS_DIR, "cleaned_attendance (2).csv"),
    defaultGender: null,
    autoCreateChildStructures: false,
    respectCentralEmailWins: false,
  },
  sectors: {
    key: "sectors",
    label: "Child structures (Monday Gold)",
    file: path.join(SCRIPTS_DIR, "cleaned_monday_gold_attendance.csv"),
    defaultGender: "MALE",
    autoCreateChildStructures: true,
    respectCentralEmailWins: true,
  },
};

const DATASET_ORDER = /** @type {const} */ (["central", "sectors"]);

function resolveDatasetKeys(datasetArg) {
  const key = String(datasetArg || "central").trim().toLowerCase();
  if (key === "all") return [...DATASET_ORDER];
  if (!DATASETS[key]) {
    throw new Error(
      `Unknown dataset "${datasetArg}". Use central, sectors, or all.`
    );
  }
  return [key];
}

function getDataset(key) {
  const config = DATASETS[key];
  if (!config) throw new Error(`Unknown dataset "${key}".`);
  return config;
}

module.exports = {
  DATASETS,
  DATASET_ORDER,
  resolveDatasetKeys,
  getDataset,
};
