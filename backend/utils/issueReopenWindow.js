"use strict";

const UNIT_MS = {
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
};

function getReopenPolicy(source) {
  if (!source) return { value: null, unit: null };
  return {
    value: source.reopen_after_value ?? null,
    unit: source.reopen_after_unit ?? null,
  };
}

function getReopenPolicyFromIssue(issue) {
  const plain = issue?.get ? issue.get({ plain: true }) : issue;
  if (!plain) return { value: null, unit: null };
  const snap = plain.escalation_rule_snapshot;
  if (snap?.reopen_after_value != null && snap?.reopen_after_unit) {
    return getReopenPolicy(snap);
  }
  return getReopenPolicy(plain.priority);
}

function reopenWindowMs(value, unit) {
  const n = Number(value);
  if (!n || n < 1 || !unit || !UNIT_MS[unit]) return 0;
  return n * UNIT_MS[unit];
}

function getReopenReferenceAt(issue) {
  const plain = issue?.get ? issue.get({ plain: true }) : issue;
  if (!plain) return null;

  if (plain.status === "CLOSED" && plain.closed_at) {
    return new Date(plain.closed_at);
  }

  if (plain.status === "RESOLVED") {
    const resolutions = plain.resolutions;
    if (Array.isArray(resolutions) && resolutions.length) {
      const latest = [...resolutions].sort(
        (a, b) => new Date(b.resolved_at) - new Date(a.resolved_at)
      )[0];
      if (latest?.resolved_at) return new Date(latest.resolved_at);
    }
    if (plain.updated_at) return new Date(plain.updated_at);
  }

  return null;
}

function getReopenAvailableAt(issue, policySource) {
  const referenceAt = getReopenReferenceAt(issue);
  if (!referenceAt) return null;

  const policy =
    policySource && (policySource.reopen_after_value != null || policySource.reopen_after_unit)
      ? getReopenPolicy(policySource)
      : getReopenPolicyFromIssue(issue);

  const ms = reopenWindowMs(policy.value, policy.unit);
  if (!ms) return referenceAt;
  return new Date(referenceAt.getTime() + ms);
}

function canReopenIssueNow(issue, policySource) {
  const availableAt = getReopenAvailableAt(issue, policySource);
  if (!availableAt) return true;
  return Date.now() >= availableAt.getTime();
}

function formatReopenWindow(value, unit) {
  if (value == null || !unit) return "No waiting period";
  const n = Number(value);
  const label =
    unit === "HOUR" ? (n === 1 ? "Hour" : "Hours") : unit === "DAY" ? (n === 1 ? "Day" : "Days") : n === 1 ? "Week" : "Weeks";
  return `${n} ${label}`;
}

function assertCanReopenByWindow(issue) {
  if (canReopenIssueNow(issue)) return;

  const availableAt = getReopenAvailableAt(issue);
  const policy = getReopenPolicyFromIssue(issue);
  const err = new Error(
    `This issue cannot be reopened yet. Wait until ${availableAt.toISOString()} (${formatReopenWindow(
      policy.value,
      policy.unit
    )} after closure).`
  );
  err.status = 400;
  err.reopen_available_at = availableAt.toISOString();
  throw err;
}

module.exports = {
  UNIT_MS,
  getReopenPolicy,
  getReopenPolicyFromIssue,
  getReopenReferenceAt,
  getReopenAvailableAt,
  canReopenIssueNow,
  formatReopenWindow,
  assertCanReopenByWindow,
};
