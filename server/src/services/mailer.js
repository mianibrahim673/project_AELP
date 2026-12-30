import { STAFF_ROLE_NAMES } from '../config/staff.js';
import { clockInPakistan, today } from '../utils/day.js';
import { HttpError } from '../utils/httpError.js';

// Sends emails through the web address of Brevo and not through SMTP, because free hosting often
// blocks SMTP. To use another provider, change only this file.
const ADDRESS = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10 * 1000;

// Without these settings no email is sent. Then development prints the code in the server console.
function readSettings() {
  const { BREVO_API_KEY: key, MAIL_FROM: from, MAIL_FROM_NAME: name } = process.env;
  return key && from ? { key, from, name: name || 'SkillLoop' } : null;
}

// Says in the log what went wrong, without the code, the key or the email address.
function refuse(reason) {
  console.error('Email not sent:', reason);
  throw new HttpError(502, 'We could not send the email. Please try again in a few minutes.');
}

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

const CODE_NOTE = 'The code works for 10 minutes. If you did not ask for it, ignore this email.';
const codeMessage = (subject, text, code) => ({
  subject,
  text: `${text}\n\n${code}\n\n${CODE_NOTE}`,
  html:
    `<p>${text}</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>` +
    `<p>${CODE_NOTE}</p>`,
  log: code,
});

async function send({ key, from, name }, email, { subject, text, html }) {
  let response;
  try {
    response = await fetch(ADDRESS, {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: from, name },
        to: [{ email }],
        subject: `${subject} - ${name}`,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    refuse(error.name === 'TimeoutError' ? 'the provider did not answer in time' : 'the provider was not reached');
  }
  if (!response.ok) {
    // A short fixed word from the provider, for example "unauthorized".
    const problem = await response.json().catch(() => null);
    refuse(`the provider answered ${response.status} ${String(problem?.code ?? '').slice(0, 50)}`);
  }
}

export const mailer = {
  // Whether this server can send real emails.
  isSetUp: () => Boolean(readSettings()),

  // Throws when this server cannot send a code at all.
  assertReady() {
    if (!readSettings() && process.env.NODE_ENV !== 'development') {
      throw new HttpError(503, 'Email is not set up on this server yet. Please try again later.');
    }
  },

  async deliver(email, message) {
    this.assertReady();
    const settings = readSettings();
    if (settings) await send(settings, email, message);
    else console.log(`[development] ${message.subject} for ${email}: ${message.log}`);
  },

  sendVerificationCode(email, code) {
    return this.deliver(email, codeMessage('Verification code', 'Enter this code to verify your email:', code));
  },

  sendPasswordResetCode(email, code) {
    return this.deliver(email, codeMessage('Password reset code', 'Enter this code to choose a new password:', code));
  },

  sendStaffLoginCode(email, code) {
    return this.deliver(email, codeMessage('Staff login code', 'Enter this code to finish your staff login:', code));
  },

  // The only email with a link. role: only for an invitation.
  sendStaffLink(email, { address, role, isReset = false }) {
    const lines = isReset
      ? ['Open this link to choose a new password for your staff account. It works once, for one hour.']
      : [
          `You are invited to work on the platform as ${STAFF_ROLE_NAMES[role]}.`,
          'Open this link to choose your password. It works once, for 48 hours.',
        ];
    const note = 'If you did not expect this email, ignore it and do not share the link.';
    return this.deliver(email, {
      subject: isReset ? 'New staff password' : 'Staff invitation',
      text: [...lines, address, note].join('\n\n'),
      html: [...lines.map(escapeHtml), `<a href="${escapeHtml(address)}">Choose a password</a>`, note]
        .map((line) => `<p>${line}</p>`)
        .join(''),
      log: address,
    });
  },

  // Without a link: users should not learn to log in from a link in an email.
  sendClassReminder(email, { title, startsAt }) {
    const lines = [
      `Your live class "${title}" starts at ${clockInPakistan(startsAt)} on ${today(startsAt)} (Pakistan time).`,
      'To join, log in to the website and open Notifications.',
    ];
    return this.deliver(email, {
      subject: 'Your live class starts soon',
      text: lines.join('\n\n'),
      html: lines.map((line) => `<p>${escapeHtml(line)}</p>`).join(''),
      log: title,
    });
  },
};

// For answers that must not show whether an email has an account. Waiting for the provider, or
// telling about its error, would show it. undo() runs when the email was not sent.
export async function sendInBackground(sending, undo) {
  try {
    await sending;
  } catch (error) {
    if (!(error instanceof HttpError)) console.error('Email not sent:', error.message);
    await undo().catch((problem) => console.error('Code not taken back:', problem.message));
  }
}
