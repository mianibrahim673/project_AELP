import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { durationText, pakistanDay, pakistanTime, today } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Field from './Field.jsx';
import Select from './Select.jsx';

const EMPTY = { course: '', group: '', title: '', date: '', time: '', minutes: '60', meetingUrl: '' };

const toForm = ({ course, group, title, startsAt, minutes, meetingUrl }) => ({
  course: course?.id ?? '',
  group: group?.id ?? '',
  title,
  date: pakistanDay(startsAt),
  time: pakistanTime(startsAt),
  minutes: String(minutes),
  meetingUrl,
});

// Plans a new class, or changes liveClass. onDone gets the text to show.
export default function LiveClassForm({ liveClass, courses, rules, onDone, onStop }) {
  const [saved] = useState(() => (liveClass ? toForm(liveClass) : EMPTY));
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const unsaved = Object.keys(EMPTY).some((name) => form[name] !== saved[name]);
  const { dialog: leaveDialog } = useLeaveWarning(unsaved);

  // An empty list when no course is chosen, or when the course has no groups.
  const groups = courses.find(({ id }) => id === form.course)?.groups ?? [];

  // The properties that every field needs.
  const field = (name) => ({
    name,
    required: true,
    value: form[name],
    error: errors[name],
    onChange: ({ target }) => setForm((current) => ({ ...current, [name]: target.value })),
  });

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await api(`/instructor/live-classes${liveClass ? `/${liveClass.id}` : ''}`, {
        method: liveClass ? 'PUT' : 'POST',
        body: { ...form, minutes: Number(form.minutes) },
      });
      onDone(liveClass ? 'Your changes are saved' : 'The class is scheduled');
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Card title={liveClass ? 'Change the class' : 'Schedule a class'}>
      <form onSubmit={save}>
        <Select
          label="Course"
          placeholder="Choose a course"
          options={courses.map(({ id, title }) => ({ value: id, label: title }))}
          disabled={Boolean(liveClass)}
          hint={liveClass ? 'To use another course, cancel this class and plan a new one.' : undefined}
          {...field('course')}
          onChange={({ target }) => setForm((current) => ({ ...current, course: target.value, group: '' }))}
        />
        {groups.length > 0 && (
          <Select
            label="Who is it for?"
            options={[
              { value: '', label: 'Everyone in the course' },
              ...groups.map(({ id, name }) => ({ value: id, label: `Only ${name}` })),
            ]}
            hint="Only these students see the class, its link and its recording."
            {...field('group')}
            required={false}
          />
        )}
        <Field label="Topic" placeholder="Hooks in practice" minLength={3} maxLength={100} {...field('title')} />
        <div className="form-grid">
          <Field label="Date" type="date" min={today()} max="9999-12-31" {...field('date')} />
          <Field label="Time" type="time" hint="Pakistan time" {...field('time')} />
        </div>
        <Select
          label="Length"
          options={rules.minutes.map((minutes) => ({ value: String(minutes), label: durationText(minutes * 60) }))}
          {...field('minutes')}
        />
        <Field
          label="Meeting link"
          type="url"
          placeholder="https://meet.google.com/abc-defg-hij"
          hint="Create the meeting in Google Meet or Zoom, then paste its link here."
          maxLength={500}
          {...field('meetingUrl')}
        />
        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <div className="header-actions">
          <Button type="submit" disabled={busy}>
            {busy && 'Please wait...'}
            {!busy && (liveClass ? 'Save changes' : 'Schedule class')}
          </Button>
          {liveClass && (
            <Button variant="secondary" onClick={onStop}>
              Stop editing
            </Button>
          )}
        </div>
      </form>
      {leaveDialog}
    </Card>
  );
}
