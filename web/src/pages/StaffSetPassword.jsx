import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import { staffRoleName } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';
import { api, errorMessage } from '../lib/api.js';

// The page of a one-time link: /staff/set-password#token. Browsers never send the part after # to a server.
export default function StaffSetPassword() {
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const { refresh } = useStaff();
  // { staff, isNew }, or null until loaded.
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setData(null);
    setProblem('');
    try {
      setData(await api('/staff/link', { method: 'POST', body: { token } }));
    } catch (error) {
      setProblem(errorMessage(error));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    if (password !== new FormData(event.currentTarget).get('confirmPassword')) {
      setErrors({ confirmPassword: 'The two passwords do not match' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api('/staff/set-password', { method: 'POST', body: { token, password } });
      // This also ended a staff session in this browser, if there was one.
      await refresh();
      navigate('/staff/login', { replace: true, state: { notice: 'Your password is saved. Log in with it now.' } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <>
        <h1>Choose a password</h1>
        <LoadState message={problem} onRetry={load} />
        {problem && (
          <p>
            <Link to="/staff/login" className="text-link">
              Go to staff login
            </Link>
          </p>
        )}
      </>
    );
  }

  const { staff, isNew } = data;
  return (
    <>
      <h1>{isNew ? `Welcome, ${staff.fullName}` : 'Choose a new password'}</h1>
      <p className="muted">
        {isNew ? `You are invited as ${staffRoleName(staff.role)}. ` : ''}Your login is {staff.email}.
      </p>
      <form onSubmit={handleSubmit}>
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
        <Button type="submit" className="button-block" disabled={busy}>
          {busy ? 'Please wait...' : 'Save password'}
        </Button>
      </form>
    </>
  );
}
