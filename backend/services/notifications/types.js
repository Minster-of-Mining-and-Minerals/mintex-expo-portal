"use strict";

/**
 * @typedef {Object} NotificationPayload
 * @property {string} recipient
 * @property {string} [subject]
 * @property {string} message
 * @property {string} [html]
 * @property {Record<string, unknown>} [metadata]
 */

/**
 * @typedef {Object} NotificationSendInput
 * @property {string} [type]
 * @property {string} [recipient] - email address
 * @property {string} [phone]
 * @property {string} [subject]
 * @property {string} message
 * @property {string} [html]
 * @property {Record<string, unknown>} [metadata]
 * @property {string} [createdBy]
 * @property {boolean} [queue]
 */

module.exports = {};
