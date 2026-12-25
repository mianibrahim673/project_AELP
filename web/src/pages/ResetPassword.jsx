import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../components/Button.jsx';
import CodeInput from '../components/CodeInput.jsx';
import Field from '../components/Field.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import { useCountdown } from '../lib/useCountdown.js';

// The server sends at most one code a minute.
const RESEND_WAIT_SECONDS = 60;

export default function ResetPassword() {
  const { refresh } = useAuth();
  // Someone who opens this page directly types the email instead.
  const knownEmail = useLocation().state?.email;
  const [email, setEmail] = useState(knownEmail ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  const [wait, setWait] = useCountdown(knownEmail ? RESEND_WAIT_SECONDS : 0);

  async function send(path, body, onSuccess) {
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      onSuccess(await api(path, { method: 'POST', body }));
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(error.fields?.code ?? errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (password !== new FormData(event.currentTarget).get('confirmPassword')) {
      setMessage('');
      setErrors({ confirmPassword: 'The two passwords do not match' });
      return;
    }
    send('/auth/reset-password', { email, code, password }, () => {
      setChanged(true);
      // The reset also ended a session in this browser, if there was one.
      refresh();
    });
  }

  function handleResend() {
    send('/auth/forgot-password', { email }, (result) => {
      setNotice(result.message);
      setCode('');
      setWait(RESEND_WAIT_SECONDS);
    });
  }

  if (changed) {
    return (
      <>
        <h1>Your password is changed</h1>
        <p className="muted">You are logged out on every device. Log in with your new password.</p>
        <Button to="/login" className="button-block">
          Log in
        </Button>
      </>
    );
  }

  return (
    <>
      <h1>Set a new password</h1>
      <p className="muted">Choose a password that is different from your current one.</p>
      <p className="muted">
        {knownEmail
          ? `If ${knownEmail} has an account, we sent it a 6-digit code. The code works for 10 minutes.`
          : 'Enter your email and the 6-digit code we sent.'}
      </p>
      <p className="muted small">Nothing there after a minute? Look in the spam folder too.</p>
      <form onSubmit={handleSubmit}>
        {!knownEmail && (
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
        )}
        <CodeInput value={code} onChange={setCode} />
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Field
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword}
        />
        <PasswordChecklist password={password} />
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <p role="status" className="muted">
          {notice}
        </p>
        <Button type="submit" className="button-block" disabled={busy || code.length !== 6}>
          Save password
        </Button>
      </form>
      <Button variant="text" onClick={handleResend} disabled={busy || wait > 0 || !email}>
        {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
      </Button>
      <p>
        <Link to="/login" className="text-link">
          Back to log in
        </Link>
      </p>
    </>
  );
}
