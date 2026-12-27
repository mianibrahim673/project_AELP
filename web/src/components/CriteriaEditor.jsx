import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Button from './Button.jsx';
import Field from './Field.jsx';

const EXAMPLES = ['Working features', 'Clean code', 'Design', 'Explanation'];

// The parts that a project is marked by. criteria: [{ name, marks }], with marks as the text of its field.
export default function CriteriaEditor({ criteria, rules, error, onChange }) {
  const list = useRef(null);
  const added = useRef(false);

  // After "Add criterion" the user can type at once.
  useEffect(() => {
    if (!added.current) return;
    added.current = false;
    list.current.querySelector('li:last-child input').focus();
  }, [criteria.length]);

  const change = (index, changes) => onChange(criteria.with(index, { ...criteria[index], ...changes }));

  return (
    <fieldset className="outcomes criteria">
      <legend>How it is marked</legend>
      <p className="muted small">Students see these parts before they start. Together they are the total marks.</p>
      <ol ref={list}>
        {criteria.map(({ name, marks }, index) => (
          <li key={index}>
            <Field
              label={`Criterion ${index + 1}`}
              required
              placeholder={EXAMPLES[index]}
              minLength={2}
              maxLength={rules.maxCriterion}
              value={name}
              onChange={(event) => change(index, { name: event.target.value })}
            />
            <Field
              label="Marks"
              aria-label={`Marks for criterion ${index + 1}`}
              type="number"
              required
              min={1}
              max={rules.maxMarks}
              step={1}
              value={marks}
              onChange={(event) => change(index, { marks: event.target.value })}
            />
            <Button
              variant="text"
              aria-label={`Remove criterion ${index + 1}`}
              disabled={criteria.length === 1}
              onClick={() => onChange(criteria.toSpliced(index, 1))}
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ol>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        disabled={criteria.length >= rules.maxCriteria}
        onClick={() => {
          added.current = true;
          onChange([...criteria, { name: '', marks: '' }]);
        }}
      >
        Add criterion
      </Button>
    </fieldset>
  );
}
