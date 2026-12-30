import { useAuth } from '../context/AuthContext.jsx';
import Button from './Button.jsx';

const CALLS = [
  { role: 'client', signUp: 'Sign up as a client', open: 'Open your client profile', variant: 'primary' },
  { role: 'freelancer', signUp: 'Sign up as a freelancer', open: 'Open your freelancer profile', variant: 'secondary' },
];

// What works today: a profile. Someone who is logged in only sees the profiles of their own roles.
export default function FreelanceCalls() {
  const { user } = useAuth();
  const calls = CALLS.filter(({ role }) => !user || user.roles.includes(role));
  if (calls.length === 0) return null;
  return (
    <div className="hero-actions">
      {calls.map(({ role, signUp, open, variant }) => (
        <Button key={role} to={user ? `/${role}/settings` : `/signup/${role}`} variant={variant} className="button-large">
          {user ? open : signUp}
        </Button>
      ))}
    </div>
  );
}
