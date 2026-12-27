import { CircleCheck, CircleX } from 'lucide-react';

// Rules that are kept or not. rules: [{ title, text, isOk }]
export default function RuleList({ rules }) {
  return (
    <ul className="checklist">
      {rules.map(({ title, text, isOk }) => (
        <li key={title} className={isOk ? 'done' : undefined}>
          {isOk ? (
            <CircleCheck size={20} aria-label="Yes:" role="img" />
          ) : (
            <CircleX size={20} aria-label="No:" role="img" />
          )}
          <span>
            {title}
            <span className="muted small table-note">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
