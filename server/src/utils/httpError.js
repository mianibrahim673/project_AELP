// An error whose message is safe to show to the user.
// fields: optional messages per form field, for example { email: 'Enter a valid email' }
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
