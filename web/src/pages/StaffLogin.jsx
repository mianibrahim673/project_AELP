import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Button from '../components/Button.jsx';
import CodeInput from '../components/CodeInput.jsx';
import Field from '../components/Field.jsx';
import { useStaff } from '../context/StaffContext.jsx';
import { api, errorMessage } from '../lib/api.js';

// Two steps: the password, then the code from the email.
export default function StaffLogin() {
  const { staff, confirmLogin } = useStaff();
  // The page the staff member wanted, or the message after a new password.
  const { from, notice } = useLocation().state ?? {};
  const [details, setDetails] = useState({ email: '', password: '' });
  // null in step 1.
  const [code, setCode] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Also runs right after a successful login.
  if (staff) return <Navigate to={from ?? '/admin'} replace />;

  async function send(event, work) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(error.fields?.code ?? errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const change = ({ target }) => setDetails((current) => ({ ...current, [target.name]: target.value }));
  const alert = message && (
    <p className="form-error" role="alert">
      {message}
    </p>
  );

  if (code !== null) {
    return (
      <>
        <h1>Enter your code</h1>
        <p className="muted">We sent a 6-digit code to {details.email}. It works for 10 minutes.</p>
        <form onSubmit={(event) => send(event, () => confirmLogin({ ...details, code }))}>
          <CodeInput value={code} onChange={setCode} />
          {alert}
          <Button type="submit" className="button-block" disabled={busy || code.length !== 6}>
            {busy ? 'Please wait...' : 'Log in'}
          </Button>
        </form>
        <Button
          variant="text"
          onClick={() => {
            setMessage('');
            setCode(null);
          }}
        >
          Back
        </Button>
      </>
    );
  }

  return (
    <>
      <h1>Staff login</h1>
      <p className="muted">Only for people who work on the platform.</p>
      <p className="form-success" role="status">
        {notice}
      </p>
      <form
        onSubmit={(event) =>
          send(event, async () => {
            await api('/staff/login', { method: 'POST', body: details });
            setCode('');
          })
        }
      >
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={details.email}
          onChange={change}
          error={errors.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={details.password}
          onChange={change}
          error={errors.password}
        />
        {alert}
        <Button type="submit" className="button-block" disabled={busy}>
          {busy ? 'Please wait...' : 'Continue'}
        </Button>
      </form>
      <p>
        <Link to="/staff/forgot-password" className="text-link">
          Forgot password?
        </Link>
      </p>
    </>
  );
}
