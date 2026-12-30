import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import RoleCards from '../components/RoleCards.jsx';
import { ROLES } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { landingPath, rememberRole, rolePath } from '../lib/landing.js';

export default function ChooseRole() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const roles = ROLES.filter((role) => user.roles.includes(role.value));
  const [selected, setSelected] = useState(roles[0]);
  const [remember, setRemember] = useState(false);

  // Only an old account that was nothing but an admin.
  if (roles.length === 0) {
    return (
      <>
        <h1>This account has no role</h1>
        <p className="muted">You cannot open a dashboard with it. Sign up with another email to use the website.</p>
        <Button to="/">Go to home page</Button>
      </>
    );
  }
  if (roles.length === 1) return <Navigate to={landingPath(user)} replace />;

  function handleSubmit(event) {
    event.preventDefault();
    rememberRole(remember ? selected.value : null);
    navigate(rolePath(selected.value));
  }

  return (
    <>
      <h1>How do you want to log in?</h1>
      <form onSubmit={handleSubmit}>
        <RoleCards
          legend="Choose a role. We will open the right dashboard for you."
          roles={roles}
          selected={selected}
          onSelect={setSelected}
        />
        <Button type="submit" className="button-block">
          Continue as {selected.label.toLowerCase()}
        </Button>
        <label className="checkbox checkbox-below">
          <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
          Remember my choice
        </label>
      </form>
    </>
  );
}
