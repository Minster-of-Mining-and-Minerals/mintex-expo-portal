"use strict";

require("dotenv").config();

const { User, sequelize } = require("../models");
const NotificationService = require("../services/notifications/NotificationService");
const { setSmsGatewayAvailable } = require("../services/notifications/smsGatewayHealth");
const { Op } = require("sequelize");

async function testMultipleSms() {
  console.log("Starting multiple SMS test...");
  
  // Set gateway to available for the test
  setSmsGatewayAvailable(true);
  
  // Find a few active users with phone numbers
  const users = await User.findAll({
    where: {
      is_active: true,
      phone_number: {
        [Op.ne]: null,
        [Op.not]: ""
      }
    },
    limit: 5 // Start with a small number to avoid spamming too many people during test
  });

  if (users.length === 0) {
    console.log("No users with phone numbers found in the database.");
    process.exit(0);
  }

  console.log(`Found ${users.length} users. Queueing SMS...`);

  let queued = 0;
  for (const user of users) {
    try {
      console.log(`Queueing SMS for ${user.full_name} (${user.phone_number})...`);
      await NotificationService.send({
        type: "TEST_MULTIPLE_SMS",
        recipient: user.email,
        phone: user.phone_number,
        subject: "Test SMS System",
        message: `Hello ${user.full_name}, this is a test of the multiple SMS sending system.`,
      });
      queued++;
    } catch (err) {
      console.error(`Failed to queue for ${user.phone_number}:`, err);
    }
  }

  console.log(`Queued ${queued} messages. Waiting for processing...`);

  // Allow some time for the queue to process
  setTimeout(() => {
    console.log("Finished waiting for queue.");
    process.exit(0);
  }, 15000);
}

testMultipleSms().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
