"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLICATION_STATUS } = require("../services/schedulePublicationService");

test("schedule publication status constants", () => {
  assert.equal(PUBLICATION_STATUS.DRAFT, "DRAFT");
  assert.equal(PUBLICATION_STATUS.PUBLISHED, "PUBLISHED");
});
