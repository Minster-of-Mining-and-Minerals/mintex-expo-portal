"use strict";

const GROUP_COMPLAINT_RESOURCE = "group_complaint";
const GROUP_COMPLAINT_ACCESS = "group_complaint:access";
const GROUP_COMPLAINT_RESOLVE = "group_complaint:resolve";

function userHasGroupComplaintAccess(user) {
  return Boolean(user?.permissions?.includes(GROUP_COMPLAINT_ACCESS));
}

function userCanResolveGroupComplaint(user) {
  const perms = user?.permissions || [];
  return (
    perms.includes(GROUP_COMPLAINT_RESOLVE) || perms.includes(GROUP_COMPLAINT_ACCESS)
  );
}

module.exports = {
  GROUP_COMPLAINT_RESOURCE,
  GROUP_COMPLAINT_ACCESS,
  GROUP_COMPLAINT_RESOLVE,
  userHasGroupComplaintAccess,
  userCanResolveGroupComplaint,
};
