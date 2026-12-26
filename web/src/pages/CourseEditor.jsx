import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CourseCover from '../components/CourseCover.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import OutcomesEditor from '../components/OutcomesEditor.jsx';
import PendingEditNotice from '../components/PendingEditNotice.jsx';
import ReviewNotice from '../components/ReviewNotice.jsx';
import Select from '../components/Select.jsx';
import StepBar from '../components/StepBar.jsx';
import TextArea from '../components/TextArea.jsx';
import { CHECKED_STATUSES, COURSE_STEPS, LEVELS } from '../config/courses.js';
import { api, errorMessage } from '../lib/api.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';

const PAGE = '/instructor/courses';
const FORM_ID = 'course-form';
const MAX_DESCRIPTION = 3000;
const LEVEL_OPTIONS = LEVELS.map((level) => ({ value: level, label: level }));

// Changes that wait for an admin are shown instead of what students see now.
function toForm(course) {
  const details = course?.pendingEdit ?? course;
  return {
    title: details?.title ?? '',
    description: details?.description ?? '',
    category: details?.category?.id ?? '',
    level: details?.level ?? '',
    // Two empty fields to start with.
    outcomes: details?.outcomes.length > 0 ? details.outcomes : ['', ''],
  };
}

// What is sent to the server: the form without empty outcomes.
const toBody = (form) => ({ ...form, outcomes: form.outcomes.filter((outcome) => outcome.trim()) });

// The choices for the category. A child is shown after its parent, as "Development: Web".
// used: the saved categories. They stay a choice after an admin has hidden them.
function categoryOptions(categories, used) {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const options = categories
    .map(({ id, name, parent }) => ({ value: id, label: parent ? `${names.get(parent)}: ${name}` : name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  for (const { id, name } of used) {
    if (!options.some(({ value }) => value === id)) options.push({ value: id, label: `${name} (now hidden)` });
  }
  return options;
}

// Step 1 of a course. The address ends in "new" or in the id of a saved course.
export default function CourseEditor() {
  const { id } = useParams();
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

  const unsaved = JSON.stringify(toBody(form)) !== JSON.stringify(toBody(toForm(course)));
  const { dialog: leaveDialog, leave } = useLeaveWarning(unsaved);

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

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setNotice('');
  }

  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => change(name, event.target.value),
  });

  async function save(event) {
    event.preventDefault();
    const body = toBody(form);
    // Without the empty fields, a message such as "Outcome 2" from the server fits what is shown.
    if (body.outcomes.length > 0) change('outcomes', body.outcomes);
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api(course ? `${PAGE}/${course.id}` : PAGE, {
        method: course ? 'PUT' : 'POST',
        body,
      });
      show(result.course);
      let done = 'Your draft is saved';
      if (CHECKED_STATUSES.includes(result.course.status)) {
        done = result.course.pendingEdit
          ? 'Your changes are sent for review'
          : 'This is what students see already, so there is nothing to review';
      }
      setNotice(done);
      if (!course) {
        loadedId.current = result.course.id;
        leave(`${PAGE}/${result.course.id}`);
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
      leave(PAGE);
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

  const options = categoryOptions(categories, [course?.category, course?.pendingEdit?.category].filter(Boolean));
  // A new course is a draft too.
  const isDraft = !course || course.status === 'draft';
  const isChecked = CHECKED_STATUSES.includes(course?.status);
  const missing = course?.checklist.filter(({ done }) => !done) ?? [];
  const canSave = isDraft || (isChecked && unsaved);
  const saveLabel = isChecked ? 'Send changes for review' : 'Save draft';

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>{course ? 'Edit course' : 'Create a course'}</h1>
          <p className="muted">Step 1 of {COURSE_STEPS.length}</p>
        </div>
        <div className="header-actions">
          <Button type="submit" form={FORM_ID} variant="secondary" disabled={busy || !canSave || options.length === 0}>
            {busy ? 'Please wait...' : saveLabel}
          </Button>
          {course ? (
            <Button to={`${PAGE}/${course.id}/lessons`}>Next: lessons</Button>
          ) : (
            <Button disabled>Next: lessons</Button>
          )}
        </div>
      </div>

      <StepBar label="Steps of a course" steps={COURSE_STEPS} current={0} base={course && `${PAGE}/${course.id}`} />

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {unsaved && <p className="muted small">You have changes that are not saved.</p>}
      {course && (
        <ReviewNotice
          course={course}
          onChange={(changed, text) => {
            show(changed);
            setNotice(text);
          }}
        />
      )}

      {course?.pendingEdit && (
        <PendingEditNotice
          course={course}
          onChange={(changed) => {
            show(changed);
            setErrors({});
            setNotice('Your changes are taken back');
          }}
        />
      )}

      <div className="side-layout">
        <Card title="Course information">
          {options.length === 0 && (
            <p className="form-error" role="alert">
              There are no categories yet. An admin must add one before you can create a course.
            </p>
          )}
          <form id={FORM_ID} onSubmit={save}>
            <fieldset className="plain-fieldset form-grid" disabled={!isDraft && !isChecked}>
              <div className="form-wide">
                <Field
                  label="Course title"
                  placeholder="TypeScript basics"
                  required
                  minLength={3}
                  maxLength={100}
                  {...field('title')}
                />
                <TextArea
                  label="Description"
                  rows={6}
                  maxLength={MAX_DESCRIPTION}
                  hint={`Up to ${MAX_DESCRIPTION} characters. ${form.description.length} used.`}
                  {...field('description')}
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
              <div className="form-wide">
                <OutcomesEditor
                  outcomes={form.outcomes}
                  onChange={(outcomes) => change('outcomes', outcomes)}
                  error={errors.outcomes}
                />
              </div>
            </fieldset>
          </form>
          {course?.status === 'draft' && (
            <Button variant="text" disabled={busy} onClick={() => setDeleting(true)}>
              Delete draft
            </Button>
          )}
        </Card>

        <div className="stack">
          <CourseCover
            course={course}
            disabled={!isDraft}
            onChange={(changes) => setCourse((current) => ({ ...current, ...changes }))}
          />
          {missing.length > 0 && (
            <Card title="Still needed">
              <p className="muted">You can save a draft without these. The course needs them before you can submit it.</p>
              <ul className="needed-list">
                {missing.map(({ need }) => (
                  <li key={need}>{need}</li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {leaveDialog}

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
