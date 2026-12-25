import { HttpError } from '../utils/httpError.js';

// No email service is connected yet. In development the code is printed in the server console.
// To send real emails later, change only this file.
export const mailer = {
  assertReady() {
    if (process.env.NODE_ENV !== 'development') {
      throw new HttpError(503, 'Email is not set up on this server yet. Please try again later.');
    }
  },

  async sendVerificationCode(email, code) {
    this.assertReady();
    console.log(`[development] Verification code for ${email}: ${code}`);
  },

  async sendPasswordResetCode(email, code) {
    this.assertReady();
    console.log(`[development] Password reset code for ${email}: ${code}`);
  },
};
