import { ChevronDown, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../lib/api.js';
import { useMenu } from '../lib/useMenu.js';
import Avatar from './Avatar.jsx';

// The menu behind the letters of the user, at the top right.
// person: { fullName, email }. links: [{ to, label, Icon }]. onLogout: logs the user out.
export default function AccountMenu({ person, links = [], onLogout }) {
  const { area, isOpen, toggle } = useMenu();
  const [message, setMessage] = useState('');

  async function handleLogout() {
    setMessage('');
    try {
      await onLogout();
    } catch (error) {
      setMessage(`You are still logged in. ${errorMessage(error)}`);
    }
  }

  return (
    <div className="account" ref={area}>
      <button
        type="button"
        className="account-button"
        aria-expanded={isOpen}
        aria-controls="account-menu"
        aria-label="Your account"
        onClick={toggle}
      >
        <Avatar name={person.fullName} />
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div id="account-menu" className="account-menu" hidden={!isOpen}>
        <p className="account-person">
          <strong>{person.fullName}</strong>
          <span className="muted small">{person.email}</span>
        </p>
        {links.map(({ to, label, Icon }) => (
          <Link key={to} to={to} className="menu-row">
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        ))}
        <button type="button" className="menu-row" onClick={handleLogout}>
          <LogOut size={18} aria-hidden="true" />
          Log out
        </button>
        {message && (
          <p className="form-error small" role="alert">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
