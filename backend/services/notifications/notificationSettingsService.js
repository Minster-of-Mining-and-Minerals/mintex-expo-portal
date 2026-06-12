"use strict";

const NOTIFICATION_SETTINGS_ROW_ID =
  "b0000000-0000-4000-8000-000000000001";

const DEFAULT_SETTINGS = {
  settings_id: NOTIFICATION_SETTINGS_ROW_ID,
  notification_mode: "EMAIL_ONLY",
  sms_provider: "SMS_GATEWAY",
  email_provider: "SMTP",
  email_enabled: true,
  sms_enabled: false,
};

let cachedSettings = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 30_000;

function deriveFlags(settings) {
  const mode = settings.notification_mode || "EMAIL_ONLY";
  return {
    ...settings,
    email_enabled:
      mode === "EMAIL_ONLY" || mode === "EMAIL_SMS",
    sms_enabled:
      mode === "SMS_ONLY" || mode === "EMAIL_SMS",
  };
}

function formatSettings(row) {
  if (!row) {
    return deriveFlags({ ...DEFAULT_SETTINGS });
  }
  const plain = row.get ? row.get({ plain: true }) : row;
  return deriveFlags({
    settings_id: plain.settings_id,
    notification_mode: plain.notification_mode,
    sms_provider: plain.sms_provider,
    email_provider: plain.email_provider,
    email_enabled: plain.email_enabled,
    sms_enabled: plain.sms_enabled,
    updated_at: plain.updated_at,
  });
}

function clearSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
}

async function getNotificationSettings() {
  const now = Date.now();
  if (cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  const { SystemNotificationSettings } = require("../../models");
  let row = await SystemNotificationSettings.findByPk(NOTIFICATION_SETTINGS_ROW_ID);

  if (!row) {
    row = await SystemNotificationSettings.create({
      ...DEFAULT_SETTINGS,
      updated_at: new Date(),
    });
  }

  cachedSettings = formatSettings(row);
  cacheExpiresAt = now + CACHE_TTL_MS;
  return cachedSettings;
}

async function updateNotificationSettings(patch) {
  const { SystemNotificationSettings } = require("../../models");
  let row = await SystemNotificationSettings.findByPk(NOTIFICATION_SETTINGS_ROW_ID);

  if (!row) {
    row = await SystemNotificationSettings.create({
      ...DEFAULT_SETTINGS,
      ...patch,
      updated_at: new Date(),
    });
  } else {
    await row.update({ ...patch, updated_at: new Date() });
  }

  clearSettingsCache();
  return formatSettings(row);
}

module.exports = {
  NOTIFICATION_SETTINGS_ROW_ID,
  DEFAULT_SETTINGS,
  getNotificationSettings,
  updateNotificationSettings,
  clearSettingsCache,
  formatSettings,
  deriveFlags,
};
