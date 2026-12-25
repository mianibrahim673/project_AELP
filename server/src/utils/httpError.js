// An error whose message is safe to show to the user.
// fields: optional messages per form field, for example { email: 'Enter a valid email' }
// code: optional fixed name that the website can check, for example EMAIL_NOT_VERIFIED
export class HttpError extends Error {
  constructor(status, message, fields, code) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}
