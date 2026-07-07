"use strict";

const section01 = require("./sections/01-foundation");
const section02 = require("./sections/02-users-and-access");
const section03 = require("./sections/03-events-domain");
const section04 = require("./sections/04-session-closure-media");
const section05 = require("./sections/05-system-branding");
const section06 = require("./sections/06-user-attachments");
const section07 = require("./sections/07-attendance-permission-categories");
const section08 = require("./sections/08-in-app-notifications");
const section09 = require("./sections/09-departments");
const section10 = require("./sections/10-issue-priorities");
const section11 = require("./sections/11-issue-escalation-domain");
const section12 = require("./sections/12-issue-reporting-guidelines");
const section13 = require("./sections/13-notification-settings-and-logs");
const section14 = require("./sections/14-portal-settings");
const section15 = require("./sections/15-schedule-publication");
const section16 = require("./sections/16-reference-document-media-type");
const { down: runBaselineDown } = require("./down");

const BASELINE_SECTIONS = [
  section01,
  section02,
  section03,
  section04,
  section05,
  section06,
  section07,
  section08,
  section09,
  section10,
  section11,
  section12,
  section13,
  section14,
  section15,
  section16,
];

async function up(queryInterface, Sequelize) {
  for (const section of BASELINE_SECTIONS) {
    await section.up(queryInterface, Sequelize);
  }
}

async function down(queryInterface) {
  await runBaselineDown(queryInterface);
}

module.exports = {
  up,
  down,
  BASELINE_SECTIONS,
};
