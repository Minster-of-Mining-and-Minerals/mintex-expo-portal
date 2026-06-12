"use strict";

const nodemailer = require("nodemailer");
const logger = require("../../utils/logger");
const { DEFAULT_APP_NAME } = require("../../utils/organizationBranding");

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : 465,
    secure: process.env.EMAIL_SECURE === "true" || true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  return cachedTransporter;
}

function resetTransporterCache() {
  cachedTransporter = null;
}

/**
 * Low-level SMTP send — used only by EmailProvider.
 * @param {{ to: string, subject: string, text: string, html?: string }} options
 */
async function sendMail({ to, subject, text, html }) {
  const transporter = getTransporter();
  const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  const appName = process.env.APP_NAME || DEFAULT_APP_NAME;

  const mailOptions = {
    from: `"${appName}" <${fromAddress}>`,
    to,
    subject,
    text,
  };

  if (html) {
    mailOptions.html = html;
  }

  const info = await transporter.sendMail(mailOptions);
  logger.info(`MailerService: email sent to ${to} | Subject: ${subject}`);
  return info;
}

module.exports = {
  sendMail,
  resetTransporterCache,
  getTransporter,
};
