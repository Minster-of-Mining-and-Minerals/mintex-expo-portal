"use strict";

const {
  createTablesInOrder,
  dropTablesInReverseOrder,
} = require("./schema/tableRunner");

const issueCategories = require("./schema/tables/issueCategories");
const issues = require("./schema/tables/issues");
const issueAttachments = require("./schema/tables/issueAttachments");
const issueEscalations = require("./schema/tables/issueEscalations");
const issueEscalationAttachments = require("./schema/tables/issueEscalationAttachments");
const issueResolutions = require("./schema/tables/issueResolutions");
const issueResolutionAttachments = require("./schema/tables/issueResolutionAttachments");
const issueActivityLogs = require("./schema/tables/issueActivityLogs");
const issueUserAssignments = require("./schema/tables/issueUserAssignments");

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

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await createTablesInOrder(queryInterface, Sequelize, ISSUE_DOMAIN_TABLES);
  },

  async down(queryInterface) {
    await dropTablesInReverseOrder(queryInterface, ISSUE_DOMAIN_TABLES);
  },
};
