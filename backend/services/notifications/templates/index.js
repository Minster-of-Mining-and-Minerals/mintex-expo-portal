"use strict";

const { DEFAULT_APP_NAME } = require("../../../utils/organizationBranding");

function welcomeUser({ name, email, password, appName = process.env.APP_NAME || DEFAULT_APP_NAME }) {
  return {
    subject: `Welcome to ${appName}!`,
    message: `Dear ${name},\nYour account has been successfully created.\nEmail: ${email}\nTemporary Password: ${password}\nPlease change your password after first login.`,
  };
}

function passwordResetOtp({ otp, appName = process.env.APP_NAME || DEFAULT_APP_NAME }) {
  return {
    subject: `Password Reset OTP - ${appName}`,
    message: `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`,
  };
}

function eventInvitation({
  fullName,
  eventTitle,
  sessionTitle,
  sessionLinkLines = "",
  startDate,
  endDate,
  eventCardUrl,
  attendanceCode,
  appName = process.env.APP_NAME || DEFAULT_APP_NAME,
}) {
  return {
    subject: `Invitation: ${eventTitle} - ${sessionTitle || "Session"}`,
    message: `
Dear ${fullName},

You have been invited to attend the following event:

Event: ${eventTitle}
Session: ${sessionTitle || "General Session"}
${sessionLinkLines}Start Date: ${startDate}
End Date: ${endDate}

Please find your digital event card and QR code for check-in at the following link:
${eventCardUrl}

Your unique attendance code is: ${attendanceCode}

We look forward to seeing you there.

Best regards,
${appName}
    `.trim(),
  };
}

module.exports = {
  welcomeUser,
  passwordResetOtp,
  eventInvitation,
};
