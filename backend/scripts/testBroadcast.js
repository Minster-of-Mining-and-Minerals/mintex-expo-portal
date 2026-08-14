const { EventParticipant, User, EventSchedule } = require('../models');
const NotificationService = require('../services/notifications/NotificationService');
const NotificationFactory = require('../services/notifications/NotificationFactory');
const { getNotificationSettings } = require('../services/notifications/notificationSettingsService');

async function testBroadcast() {
  try {
    const settings = await getNotificationSettings();
    console.log("=== DB NOTIFICATION SETTINGS ===");
    console.log(settings);
    console.log("Providers resolved:", NotificationFactory.getProvidersForMode(settings).map(p => p.channel));
    
    console.log("\n=== CHECKING PARTICIPANTS ===");
    const participants = await EventParticipant.findAll({
      limit: 5,
      include: [
        { model: User, as: "user", attributes: ["user_id", "email", "phone_number"] },
        { model: EventSchedule, as: "schedule" }
      ],
      order: [['created_at', 'DESC']]
    });

    console.log(`Found ${participants.length} recent participants.`);
    for (const p of participants) {
      console.log(`- Participant ID: ${p.participant_id}`);
      console.log(`  User Email: ${p.user?.email}`);
      console.log(`  User Phone: ${p.user?.phone_number}`);
      
      const input = {
          type: "EVENT_INVITATION",
          recipient: p.user?.email,
          phone: p.user?.phone_number || undefined,
          subject: "Test Broadcast",
          message: "Test Message",
          metadata: {
              participantId: p.participant_id,
              scheduleId: p.schedule_id,
          },
      };
      
      console.log("  Calling NotificationService.send...");
      const res = await NotificationService.send(input);
      console.log("  Result:", res);
    }
  } catch (err) {
    console.error("Test Error:", err);
  }
}

testBroadcast();
