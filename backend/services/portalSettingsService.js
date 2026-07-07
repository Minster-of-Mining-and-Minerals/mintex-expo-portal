"use strict";

const PORTAL_SETTINGS_ROW_ID =
  "c0000000-0000-4000-8000-000000000001";

const DEFAULT_SETTINGS = {
  settings_id: PORTAL_SETTINGS_ROW_ID,
  past_event_registration_enabled: false,
};

let cachedSettings = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 30_000;

function formatSettings(row) {
  if (!row) {
    return { ...DEFAULT_SETTINGS, updated_at: null };
  }
  const plain = row.get ? row.get({ plain: true }) : row;
  return {
    settings_id: plain.settings_id,
    past_event_registration_enabled: Boolean(
      plain.past_event_registration_enabled
    ),
    updated_at: plain.updated_at,
  };
}

function clearPortalSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
}

async function getPortalSettings() {
  const now = Date.now();
  if (cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  const { SystemPortalSettings } = require("../../models");
  let row = await SystemPortalSettings.findByPk(PORTAL_SETTINGS_ROW_ID);

  if (!row) {
    row = await SystemPortalSettings.create({
      ...DEFAULT_SETTINGS,
      updated_at: new Date(),
    });
  }

  cachedSettings = formatSettings(row);
  cacheExpiresAt = now + CACHE_TTL_MS;
  return cachedSettings;
}

async function isPastEventRegistrationEnabled() {
  const settings = await getPortalSettings();
  return settings.past_event_registration_enabled === true;
}

async function updatePortalSettings(patch) {
  const { SystemPortalSettings } = require("../../models");
  let row = await SystemPortalSettings.findByPk(PORTAL_SETTINGS_ROW_ID);

  if (!row) {
    row = await SystemPortalSettings.create({
      ...DEFAULT_SETTINGS,
      ...patch,
      updated_at: new Date(),
    });
  } else {
    await row.update({
      ...patch,
      updated_at: new Date(),
    });
  }

  clearPortalSettingsCache();
  return formatSettings(row);
}

module.exports = {
  PORTAL_SETTINGS_ROW_ID,
  getPortalSettings,
  isPastEventRegistrationEnabled,
  updatePortalSettings,
  clearPortalSettingsCache,
  formatSettings,
};
