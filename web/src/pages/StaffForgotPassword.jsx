import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { api, errorMessage } from '../lib/api.js';

export default function StaffForgotPassword() {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      setNotice((await api('/staff/forgot-password', { method: 'POST', body: { email } })).message);
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Forgot your staff password?</h1>
      <p className="muted">Enter your staff email and we will send you a link.</p>
      <form onSubmit={handleSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <p className="form-success" role="status">
          {notice}
        </p>
        <Button type="submit" className="button-block" disabled={busy}>
          {busy ? 'Sending...' : 'Send link'}
        </Button>
      </form>
      <p>
        <Link to="/staff/login" className="text-link">
          Back to staff login
        </Link>
      </p>
    </>
  );
}
