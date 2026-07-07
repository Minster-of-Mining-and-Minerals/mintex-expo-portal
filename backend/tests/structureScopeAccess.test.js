"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { isGlobalStructureUser } = require("../utils/structureScopeAccess");

test("isGlobalStructureUser treats null structure as global", () => {
  assert.equal(isGlobalStructureUser({ structure_id: null }), true);
  assert.equal(isGlobalStructureUser({}), true);
  assert.equal(isGlobalStructureUser({ structure_id: "abc" }), false);
});
