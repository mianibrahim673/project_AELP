import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DownloadLink from '../components/DownloadLink.jsx';
import DropArea from '../components/DropArea.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import ReviewNotice from '../components/ReviewNotice.jsx';
import Select from '../components/Select.jsx';
import StepBar from '../components/StepBar.jsx';
import Switch from '../components/Switch.jsx';
import { COURSE_STEPS } from '../config/courses.js';
import { api, errorMessage, uploadFile } from '../lib/api.js';
import { fileSize } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';
import { useUploadQueue } from '../lib/useUploadQueue.js';

const PAGE = '/instructor/courses';
const FORM_ID = 'resource-form';
const WHOLE_COURSE = 'Whole course';

// One file that is not on the server yet, or that the server refused.
function UploadRow({ item, onRemove }) {
  const { name, size, state, progress, error } = item;
  // After the last byte the server still checks the file.
  const sending = progress < 1 ? `Uploading, ${Math.floor(progress * 100)}%` : 'Checking the file...';
  return (
    <li>
      <div className="resource-name">
        <strong>{name}</strong>
        {state === 'failed' ? (
          <p className="form-error small" role="alert">
            {error}
          </p>
        ) : (
          <p className="muted small">
            {fileSize(size)}, {state === 'waiting' ? 'waiting' : sending}
          </p>
        )}
        {state === 'sending' && <progress value={progress} max={1} aria-label={`Upload of ${name}`} />}
      </div>
      <Button variant="text" onClick={onRemove}>
        {state === 'failed' ? 'Dismiss' : 'Cancel'}
      </Button>
    </li>
  );
}

// Step 3 of a course.
export default function CourseResources() {
  const { id } = useParams();
  // What the server has. null until loaded.
  const [course, setCourse] = useState(null);
  const [rules, setRules] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  // Details that are not saved yet: { [id of the file]: { title, section, allowDownload } }
  const [edits, setEdits] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  const detailsForm = useRef(null);

  const resources = course?.resources ?? [];
  const selected = resources.find((resource) => resource.id === selectedId) ?? resources[0];
  const form = selected && { ...selected, ...edits[selected.id] };
  const changed = resources.filter((resource) =>
    Object.entries(edits[resource.id] ?? {}).some(([name, value]) => resource[name] !== value),
  );

  const path = `${PAGE}/${id}/resources`;
  const showResources = (list) => setCourse((current) => ({ ...current, resources: list }));

  const queue = useUploadQueue({
    // Only saves a wasted upload. The server checks the real content.
    check(file) {
      const type = file.name.split('.').at(-1).toLowerCase();
      if (!rules.types.includes(type)) return 'Choose a PDF, DOCX, PPTX or ZIP file';
      if (file.size === 0) return 'This file is empty';
      return file.size > rules.maxMegabytes * 1024 * 1024 ? `Choose a file up to ${rules.maxMegabytes} MB` : '';
    },
    async upload(file, options) {
      showResources((await uploadFile(path, file, options)).resources);
    },
  });
  const { dialog: leaveDialog } = useLeaveWarning(changed.length > 0 || queue.busy);

  const load = useCallback(async () => {
    setMessage('');
    try {
      const result = await api(`${PAGE}/${id}`);
      setRules(result.resourceRules);
      setCourse(result.course);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function select(resource) {
    setSelectedId(resource.id);
    setErrors({});
    // On a phone the details are far below the list.
    detailsForm.current.scrollIntoView({ block: 'nearest' });
    detailsForm.current.querySelector('input').focus();
  }

  function change(name, value) {
    setEdits((current) => ({ ...current, [selected.id]: { ...current[selected.id], [name]: value } }));
    setNotice('');
  }

  const forget = (resource) => setEdits(({ [resource.id]: old, ...others }) => others);

  // Saves every file whose details were changed, not only the open one.
  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    let resource;
    try {
      for (resource of changed) {
        const { title, section, allowDownload } = { ...resource, ...edits[resource.id] };
        const result = await api(`${path}/${resource.id}`, { method: 'PUT', body: { title, section, allowDownload } });
        showResources(result.resources);
        forget(resource);
      }
      setNotice('Your draft is saved');
    } catch (error) {
      setSelectedId(resource.id);
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      showResources((await api(`${path}/${removing.id}`, { method: 'DELETE' })).resources);
      forget(removing);
      setNotice('The file is removed');
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setRemoving(null);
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

  if (!course) {
    return (
      <>
        {back}
        <h1>Add resources</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const isDraft = course.status === 'draft';
  const isFull = resources.length >= rules.maxFiles;
  const places = [
    { value: '', label: WHOLE_COURSE },
    ...course.sections.map((section) => ({ value: section.id, label: section.title })),
  ];
  const placeOf = ({ section }) => places.find(({ value }) => value === (section ?? '')).label;

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Add resources</h1>
          <p className="muted">
            Step 3 of {COURSE_STEPS.length}: {course.title}
          </p>
        </div>
        <div className="header-actions">
          {isDraft && selected && (
            <Button type="submit" form={FORM_ID} variant="secondary" disabled={busy}>
              {busy ? 'Please wait...' : 'Save draft'}
            </Button>
          )}
          <Button to={`${PAGE}/${id}/price`}>Next: price</Button>
        </div>
      </div>

      <StepBar label="Steps of a course" steps={COURSE_STEPS} current={2} base={`${PAGE}/${id}`} />

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {changed.length > 0 && <p className="muted small">You have changes that are not saved.</p>}
      <ReviewNotice
        course={course}
        onChange={(changedCourse, text) => {
          setCourse(changedCourse);
          setNotice(text);
        }}
      />

      <div className="side-layout">
        <Card title="Upload course resources">
          {isDraft && (
            <DropArea
              text="Drop files or"
              hint={`PDF, DOCX, PPTX or ZIP up to ${rules.maxMegabytes} MB. Up to ${rules.maxFiles} files and ${rules.maxTotalMegabytes} MB in one course.`}
              types={rules.types.map((type) => `.${type}`)}
              upload={{ busy: false, error: isFull ? 'This course has the most files it can have. Remove one first.' : '' }}
              disabled={isFull}
              multiple
              onFile={queue.add}
            />
          )}
          {resources.length === 0 && queue.items.length === 0 && (
            <p className="muted">No files yet. A course can also be submitted without files.</p>
          )}
          <ul className="status-list resource-list">
            {resources.map((resource) => (
              <li key={resource.id} aria-current={resource === selected ? 'true' : undefined}>
                <div className="resource-name">
                  <strong>{resource.title}</strong>
                  <p className="muted small">
                    {resource.name}
                    <br />
                    {fileSize(resource.size)}, {placeOf(resource)}
                  </p>
                </div>
                <div>
                  <Button variant="text" aria-label={`Details of ${resource.title}`} onClick={() => select(resource)}>
                    Details
                  </Button>
                  <DownloadLink
                    path={`${path}/${resource.id}/file`}
                    canUpload={isDraft}
                    aria-label={`Download ${resource.title}`}
                  >
                    Download
                  </DownloadLink>
                  {isDraft && (
                    <Button
                      variant="text"
                      aria-label={`Remove ${resource.title}`}
                      disabled={busy}
                      onClick={() => setRemoving(resource)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </li>
            ))}
            {queue.items.map((item) => (
              <UploadRow key={item.key} item={item} onRemove={() => queue.remove(item.key)} />
            ))}
          </ul>
        </Card>

        <Card title="Resource details">
          {selected ? (
            <form id={FORM_ID} ref={detailsForm} onSubmit={save}>
              <fieldset className="plain-fieldset" disabled={!isDraft || busy}>
                <p className="muted small resource-file">{selected.name}</p>
                <Field
                  label="Title"
                  required
                  maxLength={100}
                  value={form.title}
                  error={errors.title}
                  onChange={(event) => change('title', event.target.value)}
                />
                <Select
                  label="Attach to"
                  options={places}
                  value={form.section ?? ''}
                  hint={course.sections.length === 0 ? 'Add sections in step 2 to choose one here.' : ''}
                  error={errors.section}
                  onChange={(event) => change('section', event.target.value || null)}
                />
                <Switch
                  label="Allow download"
                  checked={form.allowDownload}
                  onChange={(value) => change('allowDownload', value)}
                />
                <p className="muted small">
                  Your choice is only saved for now. Students cannot open courses on this website yet.
                </p>
              </fieldset>
            </form>
          ) : (
            <p className="muted">Upload a file first. Then you can change its title here.</p>
          )}
        </Card>
      </div>

      {leaveDialog}

      {removing && (
        <Modal title="Remove this file?" onClose={() => setRemoving(null)}>
          <p>“{removing.title}” will be deleted from the course. You cannot undo this.</p>
          <div className="header-actions">
            <Button variant="danger" disabled={busy} onClick={remove}>
              Yes, remove
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>
              Keep it
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
