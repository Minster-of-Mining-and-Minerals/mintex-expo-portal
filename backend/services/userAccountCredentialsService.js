"use strict";

const bcrypt = require("bcrypt");
const { User } = require("../models");
const NotificationService = require("./notifications/NotificationService");
const { welcomeUser } = require("./notifications/templates");
const { DEFAULT_APP_NAME } = require("../utils/organizationBranding");
const { generateRandomPassword } = require("../utils/password");
const { getUserPermissionKeys } = require("../utils/userPermissions");

/**
 * True when the user has at least one active permission via roles, groups, or APK role.
 */
async function userHasAnyActivePermissions(userId) {
  const keys = await getUserPermissionKeys(userId);
  return keys.size > 0;
}

/**
 * Sends welcome credentials when a user gains their first effective permissions.
 * Idle users (no permissions) never receive account creation SMS/email.
 *
 * @param {string} userId
 * @param {{ plainPassword?: string, createdBy?: string, force?: boolean }} options
 * @returns {Promise<{ sent: boolean, reason?: string }>}
 */
async function sendAccountCredentialsIfEligible(userId, options = {}) {
  const { plainPassword, createdBy, force = false } = options;

  const user = await User.findByPk(userId, {
    attributes: [
      "user_id",
      "full_name",
      "email",
      "phone_number",
      "account_credentials_sent_at",
    ],
  });

  if (!user) {
    return { sent: false, reason: "user_not_found" };
  }

  if (user.account_credentials_sent_at && !force) {
    return { sent: false, reason: "already_sent" };
  }

  const hasPermissions = await userHasAnyActivePermissions(userId);
  if (!hasPermissions) {
    return { sent: false, reason: "no_permissions" };
  }

  const password = plainPassword || generateRandomPassword();

  const { subject, message } = welcomeUser({
    name: user.full_name,
    email: user.email,
    password,
    appName: process.env.APP_NAME || DEFAULT_APP_NAME,
  });

  await NotificationService.send({
    type: "USER_CREATED",
    recipient: user.email,
    phone: user.phone_number || undefined,
    subject,
    message,
    createdBy,
  });

  const updates = {
    account_credentials_sent_at: new Date(),
    is_first_logged_in: true,
    updated_at: new Date(),
  };

  if (!plainPassword) {
    updates.password = await bcrypt.hash(password, 10);
  }

  await user.update(updates);

  return { sent: true };
}

/**
 * Notify multiple users after bulk permission-group assignment.
 */
async function sendAccountCredentialsForUsers(userIds, options = {}) {
  const results = [];
  for (const userId of userIds) {
    try {
      const result = await sendAccountCredentialsIfEligible(userId, options);
      results.push({ userId, ...result });
    } catch (error) {
      console.error(
        `Failed to send account credentials to user ${userId}:`,
        error
      );
      results.push({ userId, sent: false, reason: "send_failed" });
    }
  }
  return results;
}

module.exports = {
  userHasAnyActivePermissions,
  sendAccountCredentialsIfEligible,
  sendAccountCredentialsForUsers,
};
