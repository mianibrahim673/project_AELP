import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { api, errorMessage } from '../lib/api.js';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');

    setErrors({});
    setMessage('');
    setSending(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email } });
      navigate('/reset-password', { state: { email } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setSending(false);
    }
  }

  return (
    <>
      <h1>Forgot your password?</h1>
      <p className="muted">Enter your email and we will send you a reset code.</p>
      <form onSubmit={handleSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <Button type="submit" className="button-block" disabled={sending}>
          {sending ? 'Sending...' : 'Send reset code'}
        </Button>
      </form>
      <p>
        <Link to="/login" className="text-link">
          Back to log in
        </Link>
      </p>
    </>
  );
}
