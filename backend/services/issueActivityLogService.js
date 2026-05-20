"use strict";

const { v4: uuidv4 } = require("uuid");
const { IssueActivityLog } = require("../models");

async function logIssueActivity(
  {
    issue_id,
    action,
    actor_user_id = null,
    from_department_id = null,
    to_department_id = null,
    from_structure_id = null,
    to_structure_id = null,
    previous_status = null,
    new_status = null,
    note = null,
    metadata = null,
    is_automatic = false,
  },
  transaction
) {
  return IssueActivityLog.create(
    {
      activity_id: uuidv4(),
      issue_id,
      action,
      actor_user_id,
      from_department_id,
      to_department_id,
      from_structure_id,
      to_structure_id,
      previous_status,
      new_status,
      note,
      metadata,
      is_automatic,
    },
    { transaction }
  );
}

module.exports = { logIssueActivity };
