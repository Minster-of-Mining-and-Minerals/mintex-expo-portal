"use strict";

/**
 * Base class for all notification delivery providers.
 */
class NotificationProvider {
  /**
   * @param {import('./types').NotificationPayload} payload
   * @returns {Promise<{ success: boolean, providerResponse?: unknown }>}
   */
  async send(_payload) {
    throw new Error("send() must be implemented by provider subclass");
  }
}

module.exports = NotificationProvider;
