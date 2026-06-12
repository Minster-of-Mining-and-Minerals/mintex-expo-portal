"use strict";

const { createTablesInOrder } = require("../../tableRunner");

const issueCategories = require("../../tables/issueCategories");
const issues = require("../../tables/issues");
const issueAttachments = require("../../tables/issueAttachments");
const issueEscalations = require("../../tables/issueEscalations");
const issueEscalationAttachments = require("../../tables/issueEscalationAttachments");
const issueResolutions = require("../../tables/issueResolutions");
const issueResolutionAttachments = require("../../tables/issueResolutionAttachments");
const issueActivityLogs = require("../../tables/issueActivityLogs");
const issueUserAssignments = require("../../tables/issueUserAssignments");

const ISSUE_DOMAIN_TABLES = [
  issueCategories,
  issues,
  issueAttachments,
  issueEscalations,
  issueEscalationAttachments,
  issueResolutions,
  issueResolutionAttachments,
  issueActivityLogs,
  issueUserAssignments,
];

async function up(queryInterface, Sequelize) {
  await createTablesInOrder(queryInterface, Sequelize, ISSUE_DOMAIN_TABLES);
}

module.exports = { up, ISSUE_DOMAIN_TABLES };
