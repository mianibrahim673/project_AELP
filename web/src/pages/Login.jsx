import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../lib/api.js';
import { landingPath } from '../lib/landing.js';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  // The page the user wanted before being sent here.
  const from = useLocation().state?.from;
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Also runs right after a successful login.
  if (user) return <Navigate to={from ?? landingPath(user)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = form.get('email');

    setErrors({});
    setMessage('');
    setSending(true);
    try {
      await login({ email, password: form.get('password'), rememberMe: form.get('rememberMe') === 'on' });
    } catch (error) {
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify-email', { state: { email, needsNewCode: true } });
        return;
      }
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setSending(false);
    }
  }

  return (
    <>
      <h1>Welcome back</h1>
      <p className="muted">Log in with your email and password.</p>
      <form onSubmit={handleSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.password}
        />
        <div className="login-options">
          <label className="checkbox">
            <input type="checkbox" name="rememberMe" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-link">
            Forgot password?
          </Link>
        </div>
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <Button type="submit" className="button-block" disabled={sending}>
          {sending ? 'Logging in...' : 'Log in'}
        </Button>
      </form>
      <p>
        <Link to="/signup" className="text-link">
          New here? Create an account
        </Link>
      </p>
    </>
  );
}
