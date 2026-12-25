import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import StepBar from '../components/StepBar.jsx';
import { COURSE_STEPS, LEVELS } from '../config/courses.js';
import { api, errorMessage } from '../lib/api.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.js';

const PAGE = '/instructor/courses';
const FORM_ID = 'course-form';
const LEVEL_OPTIONS = LEVELS.map((level) => ({ value: level, label: level }));

const toForm = (course) => ({
  title: course?.title ?? '',
  category: course?.category?.id ?? '',
  level: course?.level ?? '',
});

// The choices for the category. A child is shown after its parent, as "Development: Web".
// current: the saved category. It stays a choice after an admin has hidden it.
function categoryOptions(categories, current) {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const options = categories
    .map(({ id, name, parent }) => ({ value: id, label: parent ? `${names.get(parent)}: ${name}` : name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  if (current && !names.has(current.id)) {
    options.push({ value: current.id, label: `${current.name} (now hidden)` });
  }
  return options;
}

// Step 1 of a course. The address ends in "new" or in the id of a saved course.
export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  // null until loaded.
  const [categories, setCategories] = useState(null);
  // What the server has, or null for a course that is not saved yet.
  const [course, setCourse] = useState(null);
  const [form, setForm] = useState(toForm(null));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // The id that the page shows already, so saving a new course does not load it again.
  const loadedId = useRef(null);

  const saved = toForm(course);
  const unsaved = Object.keys(saved).some((name) => form[name] !== saved[name]);
  useLeaveWarning(unsaved);

  function show(loaded) {
    setCourse(loaded);
    setForm(toForm(loaded));
  }

  const load = useCallback(async () => {
    setMessage('');
    try {
      const [list, own] = await Promise.all([api('/categories'), id === 'new' ? null : api(`${PAGE}/${id}`)]);
      loadedId.current = id;
      show(own?.course ?? null);
      setCategories(list.categories);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    if (loadedId.current !== id) load();
  }, [id, load]);

  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => {
      setForm((current) => ({ ...current, [name]: event.target.value }));
      setNotice('');
    },
  });

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api(course ? `${PAGE}/${course.id}` : PAGE, {
        method: course ? 'PUT' : 'POST',
        body: form,
      });
      show(result.course);
      setNotice('Your draft is saved');
      if (!course) {
        loadedId.current = result.course.id;
        navigate(`${PAGE}/${result.course.id}`, { replace: true });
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
      await api(`${PAGE}/${course.id}`, { method: 'DELETE' });
      navigate(PAGE, { replace: true });
    } catch (error) {
      setMessage(errorMessage(error));
      setDeleting(false);
      setBusy(false);
    }
  }

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to my courses
      </Link>
    </p>
  );

  if (!categories) {
    return (
      <>
        {back}
        <h1>{id === 'new' ? 'Create a course' : 'Edit course'}</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const options = categoryOptions(categories, course?.category);

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>{course ? 'Edit course' : 'Create a course'}</h1>
          <p className="muted">Step 1 of {COURSE_STEPS.length}</p>
        </div>
        <div className="header-actions">
          <Button type="submit" form={FORM_ID} variant="secondary" disabled={busy || options.length === 0}>
            {busy ? 'Please wait...' : 'Save draft'}
          </Button>
          <Button disabled>Next: lessons</Button>
        </div>
      </div>

      <StepBar label="Steps of a course" steps={COURSE_STEPS} current={0} />

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {unsaved && <p className="muted small">You have changes that are not saved.</p>}

      <Card title="Course information">
        {options.length === 0 && (
          <p className="form-error" role="alert">
            There are no categories yet. An admin must add one before you can create a course.
          </p>
        )}
        <form id={FORM_ID} onSubmit={save} className="form-grid">
          <div className="form-wide">
            <Field
              label="Course title"
              placeholder="TypeScript basics"
              required
              minLength={3}
              maxLength={100}
              {...field('title')}
            />
          </div>
          <Select
            label="Category"
            options={options}
            placeholder="Choose a category"
            required
            {...field('category')}
          />
          <Select label="Level" options={LEVEL_OPTIONS} placeholder="Choose a level" required {...field('level')} />
        </form>
        {course?.status === 'draft' && (
          <Button variant="text" disabled={busy} onClick={() => setDeleting(true)}>
            Delete draft
          </Button>
        )}
      </Card>

      {deleting && (
        <Modal title="Delete this draft?" onClose={() => setDeleting(false)}>
          <p>“{course.title}” will be deleted. You cannot undo this.</p>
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
