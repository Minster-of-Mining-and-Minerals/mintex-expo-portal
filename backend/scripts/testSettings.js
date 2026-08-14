const NotificationFactory = require('./services/notifications/NotificationFactory');
const { getNotificationSettings } = require('./services/notifications/notificationSettingsService');

async function test() {
  const settings = await getNotificationSettings();
  console.log("DB Settings:", settings);
  const providers = NotificationFactory.getProvidersForMode(settings);
  console.log("Providers resolved for mode:", providers.map(p => p.channel));
}

test();
