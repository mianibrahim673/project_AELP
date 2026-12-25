import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Button from './Button.jsx';
import Field from './Field.jsx';

const MAX_OUTCOMES = 10;
const EXAMPLES = ['Add types to an existing JavaScript file', 'Describe objects with interfaces'];

// The fields "Outcome 1", "Outcome 2" and so on. outcomes: a list of texts. Empty ones are fine
// here, because they are left out when the course is saved.
export default function OutcomesEditor({ outcomes, onChange, error }) {
  const list = useRef(null);
  const added = useRef(false);

  // After "Add outcome" the user can type at once.
  useEffect(() => {
    if (!added.current) return;
    added.current = false;
    list.current.querySelector('li:last-child input').focus();
  }, [outcomes.length]);

  return (
    <fieldset className="outcomes">
      <legend>Learning outcomes</legend>
      <p className="muted small">What can a student do after this course?</p>
      <ol ref={list}>
        {outcomes.map((outcome, index) => (
          <li key={index}>
            <Field
              label={`Outcome ${index + 1}`}
              placeholder={EXAMPLES[index]}
              minLength={3}
              maxLength={150}
              value={outcome}
              onChange={(event) => onChange(outcomes.with(index, event.target.value))}
            />
            <Button
              variant="text"
              aria-label={`Remove outcome ${index + 1}`}
              onClick={() => onChange(outcomes.toSpliced(index, 1))}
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
        disabled={outcomes.length >= MAX_OUTCOMES}
        onClick={() => {
          added.current = true;
          onChange([...outcomes, '']);
        }}
      >
        Add outcome
      </Button>
    </fieldset>
  );
}
