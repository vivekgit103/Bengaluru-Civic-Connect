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
 * Brevo (formerly Sendinblue) delivers over HTTPS, which works on hosts that
 * block outbound SMTP ports. Preferred whenever BREVO_API_KEY is present.
 */
const isBrevoConfigured = () =>
  Boolean(process.env.BREVO_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());

const isEmailConfigured = () => isBrevoConfigured() || isSmtpConfigured();

/**
 * Returns true only when optional email notifications are explicitly enabled and an email provider exists.
 */
const isEmailEnabled = () => {
  return process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true' && isEmailConfigured();
};

const parseFromAddress = (value) => {
  const raw = String(value || '').trim();
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^"|"$/g, '').trim() || 'Bengaluru Civic Connect',
      email: match[2].trim(),
    };
  }
  return { name: 'Bengaluru Civic Connect', email: raw };
};

const sendViaBrevo = async ({ to, subject, text, html }) => {
  const from = parseFromAddress(process.env.EMAIL_FROM);

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY.trim(),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: from,
      to: [{ email: to }],
      subject,
      htmlContent: html || `<p>${text}</p>`,
      textContent: text,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`Brevo responded ${response.status}: ${details.slice(0, 200)}`);
  }
  return true;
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
    const payload = { to, subject, text, html: html || `<p>${escapeHtml(text)}</p>` };
    if (isBrevoConfigured()) {
      await sendViaBrevo(payload);
      return true;
    }
    const transporter = getTransporter();
    await transporter.sendMail({ from: getFromAddress(), ...payload });
    return true;
  } catch (err) {
    console.warn('Email notification failed:', err.message);
    return false;
  }
};

/**
 * Sends a 6-digit password reset code using the configured email provider.
 */
const sendPasswordResetEmail = async ({
  to,
  name,
  code,
  expiresInMinutes = 10,
}) => {
  if (!isEmailConfigured() || !to) return false;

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
    const payload = { to, subject, text, html };
    if (isBrevoConfigured()) {
      await sendViaBrevo(payload);
      return true;
    }
    const transporter = getTransporter();
    await transporter.sendMail({ from: getFromAddress(), ...payload });
    return true;
  } catch (err) {
    console.warn('Password reset email failed:', err.message);
    return false;
  }
};

module.exports = {
  isSmtpConfigured,
  isBrevoConfigured,
  isEmailConfigured,
  isEmailEnabled,
  sendEmailNotification,
  sendPasswordResetEmail,
};
