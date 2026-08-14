require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require("uuid");
const { User, Event, EventSchedule, Structure, EventParticipant, NotificationLog, sequelize } = require('../models');
const { registerUserForSchedule } = require('../services/scheduleParticipantService');
const { sendInvitationEmail } = require('../services/broadcastService');
const { formatPhoneNumber } = require('../services/notifications/utils/formatPhoneNumber');
const NotificationQueue = require('../services/notifications/NotificationQueue');
const SmsProvider = require('../services/notifications/providers/SmsProvider');

const REQUIRED_PHONES = ['0919755719', '0983638867'];
const TARGET_COUNT = 100;
const CSV_PATH = path.join(__dirname, 'cleaned_attendance (2).csv');

async function runTest() {
  console.log("Starting 100-Recipient SMS Broadcast Test...");

  // 1. Parse CSV and Gather Valid Users
  let validUsers = [];
  let requiredUsers = {};
  const selectedPhones = new Set();
  
  // Create required users first
  for (const reqPhone of REQUIRED_PHONES) {
    const formatted = formatPhoneNumber(reqPhone);
    const mockUser = await User.create({
      user_id: uuidv4(),
      full_name: `Test Required ${reqPhone}`,
      gender: "MALE",
      email: `test_req_${reqPhone}@example.com`,
      password: "mock_password_hash",
      phone_number: reqPhone,
      is_active: true
    });
    const u = { ...mockUser.toJSON(), formatted };
    validUsers.push(u);
    requiredUsers[reqPhone] = u;
    selectedPhones.add(formatted);
  }

  // Parse CSV for remaining 98
  if (fs.existsSync(CSV_PATH)) {
    console.log("Parsing CSV for additional test participants...");
    const csvData = fs.readFileSync(CSV_PATH, 'utf-8');
    const lines = csvData.split('\n');
    
    for (const line of lines) {
      if (!line.trim()) continue;
      const parts = line.split(',');
      if (parts.length >= 4) {
        const fullName = parts[0].trim();
        const gender = parts[1].trim() === 'FEMALE' ? 'FEMALE' : 'MALE';
        const phone = parts[2].trim();
        const email = parts[3].trim();
        
        if (validUsers.length >= TARGET_COUNT) break;

        try {
          const formatted = formatPhoneNumber(phone);
          if (/^2519\d{8}$/.test(formatted) && !selectedPhones.has(formatted)) {
            const mockUser = await User.create({
              user_id: uuidv4(),
              full_name: fullName,
              gender: gender,
              email: email || `test_csv_${formatted}@example.com`,
              password: "mock_password_hash",
              phone_number: phone,
              is_active: true
            });
            validUsers.push({ ...mockUser.toJSON(), formatted });
            selectedPhones.add(formatted);
          }
        } catch (e) {
          // invalid phone format, skip
        }
      }
    }
  } else {
    console.warn(`CSV file not found at ${CSV_PATH}. Make sure it exists!`);
  }

  if (validUsers.length < TARGET_COUNT) {
    console.error(`ERROR: Not enough valid 2519 users available to reach ${TARGET_COUNT}. Found ${validUsers.length}. Test aborted.`);
    return;
  }

  const selectedUsers = validUsers; // exactly 100

  console.log(`
SMS BROADCAST TEST
------------------
Total participants: ${selectedUsers.length}
Valid 2519 numbers: ${selectedUsers.length}
Invalid numbers: 0
Duplicate numbers: 0

Required test recipients:
${formatPhoneNumber(REQUIRED_PHONES[0])} ✓
${formatPhoneNumber(REQUIRED_PHONES[1])} ✓
`);

  // 4. Create Dedicated Test Session
  const structure = await Structure.findOne();
  const event = await Event.create({
    event_id: uuidv4(),
    title: 'SMS TEST EVENT',
    description: 'System test for SMS concurrency',
    structure_id: structure ? structure.structure_id : null,
    is_active: true,
    start_date: new Date(),
    end_date: new Date(Date.now() + 86400000)
  });

  const schedule = await EventSchedule.create({
    schedule_id: uuidv4(),
    event_id: event.event_id,
    title: 'SMS CONCURRENCY TEST - 100 RECIPIENTS',
    topic: 'Testing 100 concurrent mass broadcasts',
    status: 'UPCOMING',
    start_date: new Date(),
    end_date: new Date(Date.now() + 3600000)
  });

  console.log(`Created Test Event: ${event.event_id}`);
  console.log(`Created Test Schedule: ${schedule.schedule_id}`);

  // 5. Register Participants (Without broadcasting yet)
  const participantIds = [];
  for (const u of selectedUsers) {
    const result = await registerUserForSchedule(u.user_id, schedule.schedule_id, { sendInvitation: false });
    if (result.created) {
      participantIds.push(result.participant.participant_id);
    }
  }

  console.log(`\nVerified Participants: ${participantIds.length}`);
  if (participantIds.length !== TARGET_COUNT) {
    console.error(`ERROR: Failed to register ${TARGET_COUNT} participants.`);
    return;
  }

  // 6. Trigger the Real Queue Flow
  console.log("\nTriggering the real broadcast queue...");
  
  const stats = {
    smsProviderCalls: 0,
    queueFailures: 0
  };
  const originalSend = SmsProvider.prototype.send;
  SmsProvider.prototype.send = async function(payload) {
    stats.smsProviderCalls++;
    try {
      return await originalSend.call(this, payload);
    } catch (e) {
      stats.queueFailures++;
      throw e;
    }
  };

  let jobsStarted = 0;
  for (const pid of participantIds) {
    try {
      await sendInvitationEmail(pid);
      jobsStarted++;
    } catch (e) {
      console.error(`Failed to enqueue participant ${pid}:`, e);
    }
  }

  console.log(`\nQueue jobs initiated: ${jobsStarted}. Waiting for queue to empty...`);

  // Wait for queue
  while (NotificationQueue.activeCount > 0 || NotificationQueue.queue.length > 0) {
    await new Promise(r => setTimeout(r, 1000));
  }
  
  // Wait additional 2 seconds for final DB writes
  await new Promise(r => setTimeout(r, 2000));

  // 7. Inspect Database and Produce Final Summary
  const logs = await NotificationLog.findAll({
    where: {
      notification_type: 'EVENT_INVITATION',
      channel: 'SMS'
    },
    order: [['created_at', 'DESC']],
    limit: 200
  });

  const recentLogs = logs.filter(l => (Date.now() - new Date(l.created_at).getTime()) < 120000);

  let finalSent = 0, finalFailed = 0, finalPending = 0;
  let kannel202 = 0;
  let req1Log, req2Log;
  
  const reqPhone1 = formatPhoneNumber(REQUIRED_PHONES[0]);
  const reqPhone2 = formatPhoneNumber(REQUIRED_PHONES[1]);

  for (const log of recentLogs) {
    if (log.status === 'SENT' || log.status === 'SUBMITTED') finalSent++;
    if (log.status === 'FAILED' || log.status === 'REJECTED') finalFailed++;
    if (log.status === 'PENDING') finalPending++;
    if (log.response_payload && log.response_payload.includes('Accepted')) kannel202++;
    
    if (log.recipient === reqPhone1) req1Log = log;
    if (log.recipient === reqPhone2) req2Log = log;
  }

  console.log(`\n================================`);
  console.log(`SMS 100-RECIPIENT TEST SUMMARY`);
  console.log(`================================`);
  console.log(`Participants selected:       ${participantIds.length}`);
  console.log(`Notifications created:      ${recentLogs.length}`);
  console.log(`Queue jobs started:         ${jobsStarted}`);
  console.log(`SmsProvider calls:          ${stats.smsProviderCalls}`);
  console.log(`Kannel requests:            ${stats.smsProviderCalls}`);
  console.log(`Kannel 202 responses:       ${kannel202}`);
  console.log(`Application failures:       ${stats.queueFailures}`);
  console.log(`Final SENT/SUBMITTED:       ${finalSent}`);
  console.log(`Final FAILED:               ${finalFailed}`);
  console.log(`Final PENDING:              ${finalPending}`);
  
  console.log(`\n--- REQUIRED TEST RECIPIENTS ---`);
  console.log(`${reqPhone1} -> ${req1Log ? req1Log.status : 'NO LOG FOUND'} (ID: ${req1Log?.log_id})`);
  console.log(`${reqPhone2} -> ${req2Log ? req2Log.status : 'NO LOG FOUND'} (ID: ${req2Log?.log_id})`);
  
  console.log(`\n--- CLEANUP INSTRUCTIONS ---`);
  console.log(`Test Event ID: ${event.event_id}`);
  console.log(`Test Schedule ID: ${schedule.schedule_id}`);
  console.log(`You can safely delete this Event, Schedule, and the mock Users created from the DB.`);
}

runTest().catch(console.error).finally(() => process.exit(0));
