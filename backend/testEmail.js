require("dotenv").config();
const NotificationService = require("./services/notifications/NotificationService");

async function testEmail() {
  try {
    await NotificationService.sendViaChannel("EMAIL", {
      type: "CONFIG_TEST",
      recipient: process.env.EMAIL_USER,
      subject: "Email configuration test",
      message: "This is a test email from your notification service.",
    });
    console.log("Test email sent successfully!");
  } catch (error) {
    console.error("Test email failed:", error.message);
  }
}

testEmail();
