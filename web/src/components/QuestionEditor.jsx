import { X } from 'lucide-react';
import Button from './Button.jsx';
import Field from './Field.jsx';
import TextArea from './TextArea.jsx';

// One question of a quiz with its options. question: { text, options, correct }. correct is the index of
// the correct option, or null while none is chosen. onChange gets the new question.
export default function QuestionEditor({ question, rules, error, onChange }) {
  const { text, options, correct } = question;

  function removeOption(index) {
    let next = correct;
    if (correct === index) next = null;
    else if (correct > index) next = correct - 1;
    onChange({ ...question, options: options.toSpliced(index, 1), correct: next });
  }

  return (
    <>
      <TextArea
        label="Question"
        rows={3}
        required
        maxLength={rules.maxQuestion}
        value={text}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
      />
      <p className="muted small">Mark the one correct option with the circle.</p>
      {options.map((option, index) => (
        <div key={index} className="option-row">
          <input
            type="radio"
            name="correct"
            checked={correct === index}
            aria-label={`Option ${index + 1} is correct`}
            onChange={() => onChange({ ...question, correct: index })}
          />
          <Field
            label={`Option ${index + 1}`}
            required
            maxLength={rules.maxOption}
            value={option}
            onChange={(event) => onChange({ ...question, options: options.with(index, event.target.value) })}
          />
          <Button
            variant="text"
            aria-label={`Remove option ${index + 1}`}
            disabled={options.length <= rules.minOptions}
            onClick={() => removeOption(index)}
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
      ))}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        disabled={options.length >= rules.maxOptions}
        onClick={() => onChange({ ...question, options: [...options, ''] })}
      >
        Add option
      </Button>
    </>
  );
}
