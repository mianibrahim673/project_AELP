import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CriteriaEditor from '../components/CriteriaEditor.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import Switch from '../components/Switch.jsx';
import TextArea from '../components/TextArea.jsx';
import { api, errorMessage } from '../lib/api.js';
import { today } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';

const PAGE = '/instructor/assignments';
const API = '/instructor/tasks';
const FORM_ID = 'task-form';
const EMPTY = {
  kind: 'assignment',
  course: '',
  title: '',
  instructions: '',
  dueOn: '',
  marks: '100',
  criteria: [{ name: '', marks: '' }],
  passMarks: '',
  isOpen: true,
};

const toForm = ({ kind, course, title, instructions, dueOn, marks, criteria, passMarks, isOpen }) => ({
  kind,
  course: course?.id ?? '',
  title,
  instructions,
  dueOn,
  marks: String(marks),
  criteria: criteria.map((one) => ({ ...one, marks: String(one.marks) })),
  passMarks: String(passMarks ?? ''),
  isOpen,
});
// The server uses only the marks that belong to the kind.
const toBody = (form) => ({
  ...form,
  marks: Number(form.marks),
  criteria: form.criteria.map((one) => ({ ...one, marks: Number(one.marks) })),
  passMarks: Number(form.passMarks),
});

// Writes a new assignment or project, or changes one. The address ends in "new" or in the id of a saved one.
export default function TaskEditor() {
  const { id } = useParams();
  // The rules, and for a new task the courses to choose from. null until loaded.
  const [data, setData] = useState(null);
  // The form as the server has it.
  const [saved, setSaved] = useState(EMPTY);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // The id that the page shows already, so saving a new task does not load it again.
  const loadedId = useRef(null);
  const isNew = id === 'new';

  const { dialog: leaveDialog, leave } = useLeaveWarning(JSON.stringify(form) !== JSON.stringify(saved));

  const show = (task) => {
    const loaded = task ? toForm(task) : EMPTY;
    setSaved(loaded);
    setForm(loaded);
  };

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      const loaded = await api(id === 'new' ? API : `${API}/${id}`);
      loadedId.current = id;
      show(loaded.task);
      setData({ rules: loaded.rules, courses: loaded.courses ?? [loaded.task.course] });
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    if (loadedId.current !== id) load();
  }, [id, load]);

  function change(changes) {
    setForm((current) => ({ ...current, ...changes }));
    setNotice('');
  }

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const { task } = await api(isNew ? API : `${API}/${id}`, {
        method: isNew ? 'POST' : 'PUT',
        body: toBody(form),
      });
      show(task);
      setNotice(`The ${task.kind} is saved.${task.isOpen ? ' Your students see it now.' : ''}`);
      if (isNew) {
        loadedId.current = task.id;
        leave(`${PAGE}/${task.id}`);
      }
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMessage('');
    setBusy(true);
    try {
      await api(`${API}/${id}`, { method: 'DELETE' });
      leave(PAGE);
    } catch (error) {
      setMessage(errorMessage(error));
      setDeleting(false);
      setBusy(false);
    }
  }

  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: ({ target }) => change({ [name]: target.value }),
  });

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to assignments and projects
      </Link>
    </p>
  );
  const heading = isNew ? 'Create an assignment or project' : `Edit ${form.kind}`;
  if (!data) {
    return (
      <>
        {back}
        <h1>{heading}</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { rules, courses } = data;
  const isProject = form.kind === 'project';
  const total = form.criteria.reduce((sum, { marks }) => sum + Number(marks), 0);
  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>{heading}</h1>
          <p className="muted">{saved.title || `New ${form.kind}`}</p>
        </div>
        <div className="header-actions">
          {!isNew && (
            <Button variant="secondary" disabled={busy} onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Button type="submit" form={FORM_ID} disabled={busy}>
            {busy ? 'Please wait...' : `Save ${form.kind}`}
          </Button>
        </div>
      </div>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {isNew && (
        <div className="chips" role="group" aria-label="Type">
          {['assignment', 'project'].map((kind) => (
            <button
              key={kind}
              type="button"
              className="chip"
              aria-pressed={form.kind === kind}
              onClick={() => {
                change({ kind });
                setErrors({});
              }}
            >
              {kind === 'project' ? 'Project' : 'Assignment'}
            </button>
          ))}
        </div>
      )}
      <form id={FORM_ID} className="side-layout" onSubmit={save}>
        <Card title="Task details">
          <Field label="Title" required minLength={3} maxLength={100} placeholder={isProject ? 'Final project' : 'To-do app'} {...field('title')} />
          <TextArea
            label="Instructions"
            rows={10}
            required
            minLength={rules.minInstructions}
            maxLength={rules.maxInstructions}
            hint="What should students make, and how do they give it to you?"
            {...field('instructions')}
          />
          <div className="form-grid">
            <Field
              label="Due date"
              type="date"
              required
              // A date that is over may stay.
              min={saved.dueOn && saved.dueOn < today() ? saved.dueOn : today()}
              max="9999-12-31"
              {...field('dueOn')}
            />
            {isProject ? (
              <Field
                label="Pass mark"
                type="number"
                required
                min={1}
                max={Math.max(total, 1)}
                step={1}
                hint={`Of ${total} marks`}
                {...field('passMarks')}
              />
            ) : (
              <Field
                label="Total marks"
                type="number"
                required
                min={1}
                max={rules.maxMarks}
                step={1}
                {...field('marks')}
              />
            )}
          </div>
          {isProject && (
            <CriteriaEditor
              criteria={form.criteria}
              rules={rules}
              error={errors.criteria}
              onChange={(criteria) => change({ criteria })}
            />
          )}
        </Card>
        <Card title="Settings">
          <Select
            label="Course"
            required
            placeholder="Choose a course"
            options={courses.map(({ id: value, title }) => ({ value, label: title }))}
            disabled={!isNew}
            {...field('course')}
          />
          <Switch label="Show to students" checked={form.isOpen} onChange={(isOpen) => change({ isOpen })} />
          <p className="muted small">Every student of the course can read it while this is on.</p>
        </Card>
      </form>
      {leaveDialog}
      {deleting && (
        <Modal title={`Delete this ${form.kind}?`} onClose={() => setDeleting(false)}>
          <p>“{saved.title}” will be deleted, also for your students. You cannot undo this.</p>
          <div className="header-actions">
            <Button variant="danger" disabled={busy} onClick={remove}>
              Yes, delete
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setDeleting(false)}>
              Keep it
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
