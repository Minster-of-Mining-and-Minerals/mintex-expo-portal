require('dotenv').config();
const NotificationService = require('../services/notifications/NotificationService');
const SmsProvider = require('../services/notifications/providers/SmsProvider');
const logger = require('../utils/logger');
const { createLogEntry } = require('../services/notifications/notificationLogService');

async function runDiagnostic() {
  const phone = process.argv[2];
  if (!phone) {
    console.error("Please provide a real phone number to test, e.g. 251911234567");
    process.exit(1);
  }

  const { eventInvitation } = require('../services/notifications/templates/index');
  const invitation = eventInvitation({
    eventTitle: "Annual Land Authority Strategy Meeting 2026",
    sessionTopic: "Urban Development & Zoning Strategies",
    presenter: "Dr. Aster Bekele",
    sessionLink: "https://zoom.us/j/1234567890?pwd=abc",
    startDateTimeRange: "Mon, Aug 14, 2026 09:00 AM - 11:30 AM",
    eventCardUrl: "http://goldenmonday.addisland.gov.et/event-card/abcdef1234567890",
    attendanceCode: "123456"
  });
  const message = invitation.message;
  const correlationId = "SMS-" + new Date().toISOString().replace(/\D/g,'').slice(0, 14);
  
  console.log("=====================================");
  console.log(`[${correlationId}] DIAGNOSTIC TEST START`);
  console.log(`[${correlationId}] Recipient: ${phone}`);
  console.log(`[${correlationId}] Message Length: ${message.length} characters`);
  console.log(`[${correlationId}] Message Content:\n${message}`);
  console.log("=====================================\n");

  // Step 2: Queue Test (Application -> Queue -> Kannel)
  console.log(`[${correlationId}] --- TEST C: NotificationService.send() (via Queue) ---`);
  
  const payload = {
    type: "EVENT_INVITATION",
    recipient: phone,
    phone: phone,
    subject: invitation.subject,
    message: invitation.message,
    metadata: {
        testId: correlationId
    }
  };

  try {
    const start = Date.now();
    const result = await NotificationService.send(payload);
    console.log(`[${correlationId}] NotificationService returned (Queued?):`, result);

    // Give the in-memory queue 10 seconds to process the background job
    console.log(`[${correlationId}] Waiting 10 seconds for background queue to process...`);
    await new Promise(resolve => setTimeout(resolve, 10000));
    
  } catch (err) {
    console.error(`[${correlationId}] Queue Test Failed with exception:`, err);
  }

  console.log("\n=====================================");
  console.log(`[${correlationId}] Please check if the SECOND message arrived.`);
  console.log("=====================================\n");
  process.exit(0);
}

runDiagnostic();
