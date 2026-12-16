const nodemailer = require('nodemailer');
const { isSmtpConfigured } = require('../config/env');

let cachedTransporter = null;

function getTransporter() {
  if (!isSmtpConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  return cachedTransporter;
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!isSmtpConfigured()) {
    return { sent: false, configured: false };
  }

  const transporter = getTransporter();
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: 'MindCare – Password Reset Request',
    text: [
      `Hello ${name || 'there'},`,
      '',
      'You requested a password reset for your MindCare account.',
      `Reset your password using this link (valid for 30 minutes): ${resetUrl}`,
      '',
      'If you did not request this, you can safely ignore this email.'
    ].join('\n'),
    html: `
      <p>Hello ${String(name || 'there').replace(/[<>&"]/g, '')},</p>
      <p>You requested a password reset for your MindCare account.</p>
      <p><a href="${resetUrl}">Reset your password</a> (valid for 30 minutes).</p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `
  });

  return { sent: true, configured: true };
}

module.exports = { sendPasswordResetEmail };
