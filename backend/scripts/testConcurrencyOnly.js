require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require("uuid");
const { formatPhoneNumber, validatePhoneNumber } = require('../services/notifications/utils/formatPhoneNumber');
const NotificationQueue = require('../services/notifications/NotificationQueue');
const SmsProvider = require('../services/notifications/providers/SmsProvider');
const notificationLogService = require('../services/notifications/notificationLogService');

const REQUIRED_PHONES = ['0919755719', '0983638867'];
const TARGET_COUNT = 100;
const CSV_PATH = path.join(__dirname, 'cleaned_attendance (2).csv');

// --- MOCK DATABASE LOGGING ---
const logsStore = new Map();
const { NotificationLog } = require('../models');

NotificationLog.create = async function(data) {
  const log = {
    log_id: data.log_id || uuidv4(),
    ...data,
    update: async function(updates) {
      Object.assign(this, updates);
    }
  };
  logsStore.set(log.log_id, log);
  return log;
};

async function runTest() {
  console.log("Starting 100-Recipient SMS Concurrency Test (Memory Only)...");

  // 1. Gather Users
  let validUsers = [];
  let selectedPhones = new Set();
  
  for (const reqPhone of REQUIRED_PHONES) {
    const formatted = formatPhoneNumber(reqPhone);
    validUsers.push({ phone_number: reqPhone, formatted });
    selectedPhones.add(formatted);
  }

  if (fs.existsSync(CSV_PATH)) {
    console.log("Parsing CSV for additional test participants...");
    const csvData = fs.readFileSync(CSV_PATH, 'utf-8');
    const lines = csvData.split('\n');
    
    for (const line of lines) {
      if (!line.trim()) continue;
      const parts = line.split(',');
      if (parts.length >= 4) {
        const phone = parts[2].trim();
        
        if (validUsers.length >= TARGET_COUNT) break;

        try {
          const formatted = formatPhoneNumber(phone);
          if (/^2519\d{8}$/.test(formatted) && !selectedPhones.has(formatted)) {
            validUsers.push({ phone_number: phone, formatted });
            selectedPhones.add(formatted);
          }
        } catch (e) {}
      }
    }
  }

  console.log(`
SMS BROADCAST TEST
------------------
Total participants: ${validUsers.length}
Valid 2519 numbers: ${validUsers.length}
Required test recipients:
${formatPhoneNumber(REQUIRED_PHONES[0])} ✓
${formatPhoneNumber(REQUIRED_PHONES[1])} ✓
`);

  // 2. Mock Queue Jobs
  const provider = new SmsProvider();
  
  // Track stats directly
  const stats = {
    smsProviderCalls: 0,
    kannel202: 0,
    queueFailures: 0
  };
  
  const originalSend = SmsProvider.prototype.send;
  SmsProvider.prototype.send = async function(payload) {
    stats.smsProviderCalls++;
    try {
      const result = await originalSend.call(this, payload);
      if (result.statusCode === 202) stats.kannel202++;
      return result;
    } catch (e) {
      stats.queueFailures++;
      throw e;
    }
  };

  console.log("\nEnqueuing 100 real SMS invitations to Kannel...");
  
  for (let i = 0; i < validUsers.length; i++) {
    const u = validUsers[i];
    const job = {
      channel: "SMS",
      providerInstance: provider,
      notificationType: "EVENT_INVITATION",
      createdBy: uuidv4(),
      subject: "Annual Land Authority Strategy Meeting 2026",
      message: "Dear Participant, you are invited to the Annual Land Authority Strategy Meeting 2026 session: Opening Remarks. Presenter: Eng. Kena. Date: Friday, Aug 14, 2026, 9:00 AM - 10:30 AM. Session link: https://zoom.us/j/987654321. Check-in code: ATT-1234. View your event card: http://goldenmonday.addisland.gov.et/event-card/test-qr-token.",
      payload: {
        recipient: u.phone_number,
        message: "Dear Participant, you are invited to the Annual Land Authority Strategy Meeting 2026 session: Opening Remarks. Presenter: Eng. Kena. Date: Friday, Aug 14, 2026, 9:00 AM - 10:30 AM. Session link: https://zoom.us/j/987654321. Check-in code: ATT-1234. View your event card: http://goldenmonday.addisland.gov.et/event-card/test-qr-token.",
        metadata: {
          participantId: uuidv4(),
          scheduleId: uuidv4(),
        }
      }
    };
    NotificationQueue.enqueue(job);
  }

  // 3. Wait for Queue
  console.log(`Queue jobs initiated: ${validUsers.length}. Waiting for queue to empty...`);

  while (NotificationQueue.activeCount > 0 || NotificationQueue.queue.length > 0) {
    await new Promise(r => setTimeout(r, 1000));
  }
  
  await new Promise(r => setTimeout(r, 1000)); // drain time

  // 4. Summarize Results
  let finalSent = 0, finalFailed = 0, finalPending = 0;
  let req1Status = 'NO LOG', req2Status = 'NO LOG';
  
  const reqPhone1 = formatPhoneNumber(REQUIRED_PHONES[0]);
  const reqPhone2 = formatPhoneNumber(REQUIRED_PHONES[1]);

  for (const log of logsStore.values()) {
    if (log.status === 'SENT' || log.status === 'SUBMITTED') finalSent++;
    if (log.status === 'FAILED' || log.status === 'REJECTED') finalFailed++;
    if (log.status === 'PENDING') finalPending++;
    
    if (log.recipient === reqPhone1) req1Status = log.status;
    if (log.recipient === reqPhone2) req2Status = log.status;
  }

  console.log(`\n================================`);
  console.log(`SMS 100-RECIPIENT TEST SUMMARY`);
  console.log(`================================`);
  console.log(`Queue jobs started:         ${validUsers.length}`);
  console.log(`SmsProvider calls:          ${stats.smsProviderCalls}`);
  console.log(`Kannel 202 responses:       ${stats.kannel202}`);
  console.log(`Application failures:       ${stats.queueFailures}`);
  console.log(`Final SENT/SUBMITTED:       ${finalSent}`);
  console.log(`Final FAILED:               ${finalFailed}`);
  console.log(`Final PENDING:              ${finalPending}`);
  
  console.log(`\n--- REQUIRED TEST RECIPIENTS ---`);
  console.log(`${reqPhone1} -> ${req1Status}`);
  console.log(`${reqPhone2} -> ${req2Status}`);
  
  console.log(`\nIf you received the SMS on your test phones, then Kannel successfully processed all messages.`);
}

runTest().catch(console.error).finally(() => process.exit(0));
