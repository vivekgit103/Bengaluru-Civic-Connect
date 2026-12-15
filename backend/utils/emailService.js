const nodemailer = require('nodemailer');

let cachedTransporter = null;

/**
 * Returns true when SMTP credentials exist. Password reset codes use SMTP
 * whenever it is configured, even if optional complaint notifications are off.
 */
const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
};

/**
 * Returns true only when optional email notifications are explicitly enabled and SMTP credentials exist.
 */
const isEmailEnabled = () => {
  return (
    process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true' && isSmtpConfigured()
  );
};

const getTransporter = () => {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      connectionTimeout: 20000,
      greetingTimeout: 20000,
      socketTimeout: 30000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

const getFromAddress = () => {
  return (
    process.env.EMAIL_FROM ||
    process.env.SMTP_USER ||
    'Bengaluru Civic Connect <noreply@bengalurucivicconnect.in>'
  );
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Sends an email notification if enabled via env flag. Fails silently with warning so API flow is never blocked.
 */
const sendEmailNotification = async ({ to, subject, text, html }) => {
  if (!isEmailEnabled() || !to) return false;

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    });
    return true;
  } catch (err) {
    console.warn('Email notification failed:', err.message);
    return false;
  }
};

/**
 * Sends a 6-digit password reset code. Returns false when SMTP is not configured or sending fails.
 */
const sendPasswordResetEmail = async ({
  to,
  name,
  code,
  expiresInMinutes = 10,
}) => {
  if (!isSmtpConfigured() || !to) return false;

  const safeName = name || 'Citizen';
  const subject = 'Your Bengaluru Civic Connect password reset code';
  const text = [
    `Hi ${safeName},`,
    '',
    `Your password reset code is: ${code}`,
    '',
    `This code expires in ${expiresInMinutes} minutes. Enter it in the app to set a new password.`,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
    '',
    '— Bengaluru Civic Connect',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #0369a1; margin-bottom: 8px;">Bengaluru Civic Connect</h2>
      <p>Hi ${escapeHtml(safeName)},</p>
      <p>Use the code below to reset your password. It expires in ${Number(expiresInMinutes)} minutes.</p>
      <div style="margin: 20px 0; padding: 16px 24px; background: #f1f5f9; border-radius: 12px; text-align: center;">
        <span style="font-size: 30px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">${escapeHtml(code)}</span>
      </div>
      <p style="font-size: 13px; color: #64748b;">If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
      <p style="font-size: 13px; color: #64748b;">— Bengaluru Civic Connect</p>
    </div>
  `;

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn('Password reset email failed:', err.message);
    return false;
  }
};

module.exports = {
  isSmtpConfigured,
  isEmailEnabled,
  sendEmailNotification,
  sendPasswordResetEmail,
};
