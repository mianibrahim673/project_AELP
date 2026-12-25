import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import Select from '../components/Select.jsx';
import { INTERESTS, ROLES } from '../config/roles.js';
import { api, errorMessage } from '../lib/api.js';

const INTEREST_OPTIONS = INTERESTS.map((interest) => ({ value: interest, label: interest }));

export default function SignupForm() {
  const { role: roleValue } = useParams();
  const role = ROLES.find((item) => item.value === roleValue);
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (!role) return <Navigate to="/signup" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = form.get('password');

    setMessage('');
    if (password !== form.get('confirmPassword')) {
      setErrors({ confirmPassword: 'The two passwords do not match' });
      return;
    }

    setErrors({});
    setSending(true);
    try {
      const { user } = await api('/auth/register', {
        method: 'POST',
        body: {
          fullName: form.get('fullName'),
          email: form.get('email'),
          password,
          role: role.value,
          mainInterest: form.get('mainInterest') ?? undefined,
          acceptTerms: form.get('acceptTerms') === 'on',
        },
      });
      navigate('/verify-email', { state: { email: user.email } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setSending(false);
    }
  }

  return (
    <>
      <h1>{role.signupTitle}</h1>
      <p className="muted">{role.signupText}</p>
      <form onSubmit={handleSubmit}>
        <Field
          label="Full name"
          name="fullName"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          error={errors.fullName}
        />
        <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters, with a letter and a number"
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
        {role.value === 'student' && (
          <Select
            label="Main interest"
            name="mainInterest"
            options={INTEREST_OPTIONS}
            placeholder="Choose one (optional)"
            error={errors.mainInterest}
          />
        )}
        <label className="checkbox">
          <input type="checkbox" name="acceptTerms" required />I agree to the terms and privacy policy
        </label>
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <Button type="submit" className="button-block" disabled={sending}>
          {sending ? 'Creating account...' : `Create ${role.label.toLowerCase()} account`}
        </Button>
      </form>
      <p>
        <Link to="/signup" className="text-link">
          Choose a different role
        </Link>
      </p>
    </>
  );
}
