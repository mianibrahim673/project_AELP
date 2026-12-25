import { useState } from 'react';
import Button from '../components/Button.jsx';
import { PRODUCT_NAME } from '../config/brand.js';
import { ROLES } from '../config/roles.js';

export default function SignupRole() {
  const [selected, setSelected] = useState(ROLES[0]);

  return (
    <>
      <h1>Create your account</h1>
      <fieldset className="role-list">
        <legend className="muted">How do you want to use {PRODUCT_NAME} first?</legend>
        {ROLES.map((role) => (
          <label key={role.value} className="role-card">
            <span className="role-icon">
              <role.Icon size={20} aria-hidden="true" />
            </span>
            <span className="role-text">
              <strong>{role.label}</strong>
              <span className="muted">{role.summary}</span>
            </span>
            <input
              type="radio"
              name="role"
              value={role.value}
              checked={selected.value === role.value}
              onChange={() => setSelected(role)}
            />
          </label>
        ))}
      </fieldset>
      <Button to={`/signup/${selected.value}`} className="button-block">
        Continue as {selected.label.toLowerCase()}
      </Button>
      <p className="muted small">You can add other roles later.</p>
    </>
  );
}
