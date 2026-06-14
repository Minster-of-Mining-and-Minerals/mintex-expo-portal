"use strict";

const { DEFAULT_APP_NAME } = require("../../../utils/organizationBranding");

const INVITATION_SIGNOFF_NAME =
  process.env.INVITATION_SIGNOFF_NAME || "Land Authority Event Management";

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
  eventTitle,
  sessionTopic,
  presenter = "",
  sessionLink = "",
  startDateTimeRange,
  eventCardUrl,
  attendanceCode,
  signOffName = INVITATION_SIGNOFF_NAME,
}) {
  const bodyLines = [`Topic: ${sessionTopic}`];

  const presenterName = String(presenter || "").trim();
  if (presenterName) {
    bodyLines.push(`Presenter: ${presenterName}`);
  }

  const link = String(sessionLink || "").trim();
  if (link) {
    bodyLines.push(`Session Link: ${link}`);
  }

  bodyLines.push(
    `Start Date & Time: ${startDateTimeRange}`,
    "Please find your QR code for check-in at the following link:",
    eventCardUrl,
    `Attendee Code: ${attendanceCode}`
  );

  const message = [
    eventTitle,
    "",
    bodyLines.join("\n"),
    "",
    "Best regards,",
    signOffName,
  ].join("\n");

  return {
    subject: eventTitle,
    message,
  };
}

module.exports = {
  welcomeUser,
  passwordResetOtp,
  eventInvitation,
  INVITATION_SIGNOFF_NAME,
};
