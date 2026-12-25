import { useState } from 'react';
import { cleanTag, MAX_TAG_LENGTH, MAX_TAGS, tagProblem } from '../lib/tags.js';
import Button from './Button.jsx';
import FieldShell from './FieldShell.jsx';
import TagList from './TagList.jsx';

// Adds and removes short texts such as skills. It saves nothing itself: onChange gets the new list.
// suggestion: an optional tag the user can add with one click. It is never added on its own.
export default function TagEditor({ label, tags, onChange, tone, placeholder, suggestion, buttonText = 'Add', error }) {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState('');

  function add(text) {
    const tag = cleanTag(text);
    if (!tag) return;
    const reason = tagProblem(tags, tag);
    setProblem(reason ?? '');
    if (reason) return;
    onChange([...tags, tag]);
    setValue('');
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' && event.key !== ',') return;
    // Enter would send a form around this field, and the comma would stay in the text.
    event.preventDefault();
    add(value);
  }

  return (
    <div>
      <FieldShell
        label={label}
        hint={`${tags.length} of ${MAX_TAGS}. Press Enter to add.`}
        error={problem || error}
      >
        {(control) => (
          <div className="tag-input">
            <input
              type="text"
              placeholder={placeholder}
              maxLength={MAX_TAG_LENGTH}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setProblem('');
              }}
              onKeyDown={handleKeyDown}
              // A skill that was typed but not added would otherwise be lost on save.
              onBlur={() => add(value)}
              {...control}
            />
            <Button variant="secondary" onClick={() => add(value)}>
              {buttonText}
            </Button>
          </div>
        )}
      </FieldShell>
      <TagList tags={tags} tone={tone} onRemove={(tag) => onChange(tags.filter((other) => other !== tag))} />
      {suggestion && !tagProblem(tags, suggestion) && (
        <Button variant="text" onClick={() => add(suggestion)}>
          Add “{suggestion}” from your sign-up
        </Button>
      )}
    </div>
  );
}
