import { Check, Circle } from 'lucide-react';

// The same rules as passwordProblem in server/src/validators/auth.js. The server has the final say.
const RULES = [
  { label: 'At least 8 characters', isMet: (password) => password.length >= 8 },
  { label: 'At least one letter', isMet: (password) => /\p{L}/u.test(password) },
  { label: 'At least one number', isMet: (password) => /\d/.test(password) },
];

export default function PasswordChecklist({ password }) {
  return (
    <ul className="password-rules" aria-label="Password rules">
      {RULES.map(({ label, isMet }) => {
        const met = isMet(password);
        const Icon = met ? Check : Circle;
        return (
          <li key={label} className={met ? 'met' : undefined}>
            <Icon size={16} role="img" aria-hidden={false} aria-label={met ? 'Done' : 'Not done'} />
            {label}
          </li>
        );
      })}
    </ul>
  );
}
