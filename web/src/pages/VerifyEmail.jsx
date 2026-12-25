import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../components/Button.jsx';
import CodeInput from '../components/CodeInput.jsx';
import Field from '../components/Field.jsx';
import { api, errorMessage } from '../lib/api.js';

// The server sends at most one code a minute.
const RESEND_WAIT_SECONDS = 60;

export default function VerifyEmail() {
  // Someone who opens this page directly types the email instead.
  // needsNewCode: sent here from login, so the first code is probably too old.
  const { email: knownEmail, needsNewCode } = useLocation().state ?? {};
  const [email, setEmail] = useState(knownEmail ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [wait, setWait] = useState(knownEmail && !needsNewCode ? RESEND_WAIT_SECONDS : 0);

  useEffect(() => {
    if (wait === 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function send(path, body, onSuccess) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      onSuccess(await api(path, { method: 'POST', body }));
    } catch (problem) {
      setError(problem.fields?.email ?? problem.fields?.code ?? errorMessage(problem));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    send('/auth/verify-email', { email, code }, () => setVerified(true));
  }

  function handleResend() {
    send('/auth/resend-code', { email }, (result) => {
      setNotice(result.message);
      setCode('');
      setWait(RESEND_WAIT_SECONDS);
    });
  }

  if (verified) {
    return (
      <>
        <h1>Your email is verified</h1>
        <p className="muted">Your account is ready. You can log in now.</p>
        <Button to="/login" className="button-block">
          Log in
        </Button>
      </>
    );
  }

  return (
    <>
      <h1>Check your email</h1>
      <p className="muted">
        {knownEmail ? `Enter the 6-digit code we sent to ${knownEmail}.` : 'Enter your email and the 6-digit code we sent.'}
      </p>
      {needsNewCode && (
        <p>Your email is not verified yet. If your code is older than 10 minutes, ask for a new one below.</p>
      )}
      <form onSubmit={handleSubmit}>
        {!knownEmail && (
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        )}
        <CodeInput value={code} onChange={setCode} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p role="status" className="muted">
          {notice}
        </p>
        <Button type="submit" className="button-block" disabled={busy || code.length !== 6}>
          Verify email
        </Button>
      </form>
      <Button variant="text" onClick={handleResend} disabled={busy || wait > 0 || !email}>
        {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
      </Button>
    </>
  );
}
