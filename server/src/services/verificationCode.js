import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';

export const CODE_LIFETIME_MS = 10 * 60 * 1000;
export const RESEND_WAIT_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;

// Returns the code to send and the record to store. The plain code is never stored.
export async function createVerification() {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const now = Date.now();

  return {
    code,
    verification: {
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(now + CODE_LIFETIME_MS),
      sentAt: new Date(now),
      attempts: 0,
    },
  };
}
