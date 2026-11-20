"use strict";

const { checkPermission } = require("./authMiddleware");

module.exports = (resourceOrCode, action) => {
  if (action !== undefined) {
    return checkPermission(resourceOrCode, action);
  }
  if (typeof resourceOrCode === "string" && resourceOrCode.includes(":")) {
    const [res, act] = resourceOrCode.split(":");
    return checkPermission(res, act);
  }
  return checkPermission(resourceOrCode, "");
};

