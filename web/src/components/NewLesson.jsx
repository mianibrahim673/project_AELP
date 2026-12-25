import { useState } from 'react';
import { fileSize, today } from '../lib/format.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import DropArea from './DropArea.jsx';
import Field from './Field.jsx';
import Select from './Select.jsx';

const EMPTY = { title: '', availableFrom: '' };

// The form for a new lesson with its video.
// places: the sections as choices. section: the chosen one, or empty for the last one.
// check(file) returns what is wrong with a video, or empty. onStarted(true or false) tells whether
// something was filled in. onAdd(body, file) returns the messages for the fields, or null when saved.
export default function NewLesson({ places, section, onSection, hint, isFull, busy, check, onStarted, onAdd }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [errors, setErrors] = useState({});

  // The chosen section may have been removed.
  const place = places.some(({ value }) => value === section) ? section : places.at(-1).value;

  function show(newForm, newFile) {
    setForm(newForm);
    setFile(newFile);
    onStarted(Boolean(newForm.title.trim() || newForm.availableFrom || newFile));
  }

  function choose(chosen) {
    const problem = check(chosen);
    setFileError(problem);
    if (problem) return;
    // The name of the video is a start for the title.
    const title = form.title || [...chosen.name.replace(/\.[^.]*$/, '')].slice(0, 80).join('');
    show({ ...form, title }, chosen);
  }

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    if (!file) {
      setFileError('Choose a video first');
      return;
    }
    const problems = await onAdd({ ...form, section: place }, file);
    if (problems) setErrors(problems);
    else show(EMPTY, null);
  }

  return (
    <Card title="Upload a recorded lesson">
      <DropArea
        text={file ? `${file.name} (${fileSize(file.size)})` : 'Drop a video or'}
        hint={hint}
        types={['.mp4']}
        upload={{ busy: false, error: isFull ? 'This course has the most lessons it can have.' : fileError }}
        disabled={isFull || busy}
        onFile={choose}
      />
      <form onSubmit={submit}>
        <fieldset className="plain-fieldset" disabled={isFull || busy}>
          <div className="form-grid">
            <Field
              label="Lesson title"
              required
              maxLength={100}
              value={form.title}
              error={errors.title}
              onChange={(event) => show({ ...form, title: event.target.value }, file)}
            />
            <Field
              label="Available from"
              type="date"
              min={today()}
              max="9999-12-31"
              hint="Optional"
              value={form.availableFrom}
              error={errors.availableFrom}
              onChange={(event) => show({ ...form, availableFrom: event.target.value }, file)}
            />
            <Select
              label="Section"
              options={places}
              value={place}
              error={errors.section}
              onChange={(event) => onSection(event.target.value)}
            />
          </div>
          <Button type="submit">Add lesson and upload</Button>
        </fieldset>
      </form>
    </Card>
  );
}
