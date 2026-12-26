import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DropArea from '../components/DropArea.jsx';
import Field from '../components/Field.jsx';
import LessonSection from '../components/LessonSection.jsx';
import LessonVideo from '../components/LessonVideo.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import NewLesson from '../components/NewLesson.jsx';
import ReviewNotice from '../components/ReviewNotice.jsx';
import SectionDialog from '../components/SectionDialog.jsx';
import Select from '../components/Select.jsx';
import StepBar from '../components/StepBar.jsx';
import Switch from '../components/Switch.jsx';
import { COURSE_STEPS } from '../config/courses.js';
import { api, errorMessage, uploadFile } from '../lib/api.js';
import { today } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';
import { useUploadQueue } from '../lib/useUploadQueue.js';

const PAGE = '/instructor/courses';
const FORM_ID = 'lesson-form';

const lessonsOf = (lessons, section) => lessons.filter((lesson) => lesson.section === section.id);

// What the server needs to save the order: [{ id, lessons: [id] }]
const toOutline = ({ sections, lessons }) =>
  sections.map((section) => ({ id: section.id, lessons: lessonsOf(lessons, section).map(({ id }) => id) }));

const toForm = ({ title, section, availableFrom, freePreview }) => ({
  title,
  section,
  availableFrom: availableFrom ?? '',
  freePreview,
});

// Step 2 of a course.
export default function CourseLessons() {
  const { id } = useParams();
  // What the server has. null until loaded.
  const [course, setCourse] = useState(null);
  const [rules, setRules] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  // Settings that are not saved yet: { [id of the lesson]: { title, freePreview, ... } }
  const [edits, setEdits] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  // The open question or form: { type, section or lesson }.
  const [dialog, setDialog] = useState(null);
  // The section that "Add lesson" was clicked in, and whether the new lesson has something typed.
  const [newSection, setNewSection] = useState('');
  const [newStarted, setNewStarted] = useState(false);
  const settings = useRef(null);
  const newLesson = useRef(null);
  const moving = useRef(false);

  const { sections = [], lessons = [] } = course ?? {};
  const selected = lessons.find((lesson) => lesson.id === selectedId) ?? lessons[0];
  const form = selected && { ...toForm(selected), ...edits[selected.id] };
  const changed = lessons.filter((lesson) =>
    Object.entries(edits[lesson.id] ?? {}).some(([name, value]) => toForm(lesson)[name] !== value),
  );

  const path = `${PAGE}/${id}`;
  const showOutline = (outline) =>
    setCourse((current) => ({ ...current, sections: outline.sections, lessons: outline.lessons }));

  // Only saves a wasted upload. The server checks the real content.
  function checkVideo(file) {
    const type = file.name.split('.').at(-1).toLowerCase();
    if (!rules.types.includes(type)) return 'Choose an MP4 video';
    if (file.size === 0) return 'This file is empty';
    return file.size > rules.maxMegabytes * 1024 * 1024 ? `Choose a video up to ${rules.maxMegabytes} MB` : '';
  }

  const queue = useUploadQueue({
    check: checkVideo,
    async upload(file, { target, ...options }) {
      showOutline(await uploadFile(`${path}/lessons/${target}/video`, file, { method: 'PUT', ...options }));
      setNotice(`The video “${file.name}” is uploaded`);
    },
  });
  const uploadOf = (lesson) => queue.items.find(({ target }) => target === lesson.id);
  const { dialog: leaveDialog } = useLeaveWarning(changed.length > 0 || queue.busy || newStarted);

  const load = useCallback(async () => {
    setMessage('');
    try {
      const result = await api(`${PAGE}/${id}`);
      setRules(result.lessonRules);
      setCourse(result.course);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // On a phone the forms are far below the list.
  function goTo(place) {
    place.current.scrollIntoView({ block: 'nearest' });
    place.current.querySelector('input:not([hidden])')?.focus({ preventScroll: true });
  }

  function select(lesson) {
    setSelectedId(lesson.id);
    setErrors({});
    goTo(settings);
  }

  function change(name, value) {
    setEdits((current) => ({ ...current, [selected.id]: { ...current[selected.id], [name]: value } }));
    setNotice('');
  }

  const forget = (lesson) => setEdits(({ [lesson.id]: old, ...others }) => others);

  function start() {
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
  }

  // Saves every lesson whose settings were changed, not only the open one.
  async function save(event) {
    event.preventDefault();
    start();
    let lesson;
    try {
      for (lesson of changed) {
        const body = { ...toForm(lesson), ...edits[lesson.id] };
        showOutline(await api(`${path}/lessons/${lesson.id}`, { method: 'PUT', body }));
        forget(lesson);
      }
      setNotice('Your draft is saved');
    } catch (error) {
      setSelectedId(lesson.id);
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // After an approval only this can change, so it is saved at once.
  async function savePreview(freePreview) {
    if (busy) return;
    start();
    try {
      showOutline(await api(`${path}/lessons/${selected.id}/preview`, { method: 'PUT', body: { freePreview } }));
      setNotice(`“${selected.title}” is ${freePreview ? 'now a free preview' : 'not a free preview any more'}`);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // Saves the lesson first and then uploads its video. Returns the messages for the fields, or null.
  async function addLesson(body, file) {
    start();
    try {
      const result = await api(`${path}/lessons`, { method: 'POST', body: { ...body, freePreview: false } });
      showOutline(result);
      setSelectedId(result.lessonId);
      queue.add(file, result.lessonId);
      setNotice('The lesson is added. Stay on this page until its video is uploaded.');
      return null;
    } catch (error) {
      setMessage(errorMessage(error));
      return error.fields ?? {};
    } finally {
      setBusy(false);
    }
  }

  async function removeLesson(lesson) {
    start();
    try {
      const upload = uploadOf(lesson);
      if (upload) queue.remove(upload.key);
      showOutline(await api(`${path}/lessons/${lesson.id}`, { method: 'DELETE' }));
      forget(lesson);
      setNotice('The lesson is removed');
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setDialog(null);
      setBusy(false);
    }
  }

  async function removeSection(section) {
    start();
    try {
      const result = await api(`${path}/sections/${section.id}`, { method: 'DELETE' });
      showOutline(result);
      const files = result.movedResources;
      setNotice(
        files > 0
          ? `The section is removed. Its resources (${files}) now belong to the whole course.`
          : 'The section is removed',
      );
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setDialog(null);
      setBusy(false);
    }
  }

  // Shows a new order at once and saves it. When that fails, the old order comes back.
  async function saveOrder(outline, done) {
    const isSame = JSON.stringify(toOutline(outline)) === JSON.stringify(toOutline({ sections, lessons }));
    if (moving.current || isSame) return;
    moving.current = true;
    setMessage('');
    setNotice('');
    showOutline(outline);
    try {
      showOutline(await api(`${path}/outline`, { method: 'PUT', body: { sections: toOutline(outline) } }));
      setNotice(done);
    } catch (error) {
      showOutline({ sections, lessons });
      setMessage(errorMessage(error));
    } finally {
      moving.current = false;
    }
  }

  // Puts a lesson before another one, or at the end of the section when beforeId is null.
  function moveLesson(lessonId, section, beforeId) {
    if (lessonId === beforeId) return;
    const lesson = lessons.find((one) => one.id === lessonId);
    const others = lessons.filter((one) => one !== lesson);
    const index = beforeId ? others.findIndex((one) => one.id === beforeId) : others.length;
    const list = others.toSpliced(index, 0, { ...lesson, section: section.id });
    // An unsaved choice of another section would move it back later.
    if (edits[lessonId]) {
      setEdits((current) => ({ ...current, [lessonId]: { ...current[lessonId], section: section.id } }));
    }
    const inside = lessonsOf(list, section);
    const place = inside.findIndex((one) => one.id === lessonId) + 1;
    saveOrder({ sections, lessons: list }, `“${lesson.title}” is now ${place} of ${inside.length} in “${section.title}”`);
  }

  function moveSection(index, step) {
    const section = sections[index];
    const list = sections.toSpliced(index, 1).toSpliced(index + step, 0, section);
    saveOrder({ sections: list, lessons }, `“${section.title}” is now section ${index + step + 1} of ${list.length}`);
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
        <h1>Add lessons</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const isDraft = course.status === 'draft';
  const isApproved = !isDraft && course.status !== 'review';
  const places = sections.map((section) => ({ value: section.id, label: section.title }));
  const videoHint = `MP4 up to ${rules.maxMegabytes} MB`;
  const selectedUpload = selected && uploadOf(selected);

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Add lessons</h1>
          <p className="muted">
            Step 2 of {COURSE_STEPS.length}: {course.title}
          </p>
        </div>
        <div className="header-actions">
          {isDraft && selected && (
            <Button type="submit" form={FORM_ID} variant="secondary" disabled={busy}>
              {busy ? 'Please wait...' : 'Save draft'}
            </Button>
          )}
          <Button to={`${path}/resources`}>Next: resources</Button>
        </div>
      </div>

      <StepBar label="Steps of a course" steps={COURSE_STEPS} current={1} base={path} />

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
        <div className="stack">
          {sections.map((section, index) => (
            <LessonSection
              key={section.id}
              section={section}
              number={index + 1}
              isLast={index === sections.length - 1}
              lessons={lessonsOf(lessons, section)}
              selected={selected}
              uploadOf={uploadOf}
              isDraft={isDraft}
              busy={busy}
              onSelect={select}
              onRemove={(lesson) => setDialog({ type: 'remove-lesson', lesson })}
              onStop={(upload) => queue.remove(upload.key)}
              onMove={moveLesson}
              onMoveSection={(step) => moveSection(index, step)}
              onRename={() => setDialog({ type: 'section', section })}
              onRemoveSection={() => setDialog({ type: 'remove-section', section })}
              onAdd={() => {
                setNewSection(section.id);
                goTo(newLesson);
              }}
            />
          ))}

          {isDraft && (
            <Card title={sections.length === 0 ? 'Start with a section' : ''}>
              {sections.length === 0 && (
                <p className="muted">A section groups your lessons, for example “Getting started”.</p>
              )}
              <Button
                variant="secondary"
                disabled={busy || sections.length >= rules.maxSections}
                onClick={() => setDialog({ type: 'section', section: null })}
              >
                Add section
              </Button>
              {sections.length >= rules.maxSections && (
                <p className="muted small">A course can have up to {rules.maxSections} sections.</p>
              )}
            </Card>
          )}
          {!isDraft && sections.length === 0 && <p className="muted">This course has no lessons.</p>}

          {isDraft && sections.length > 0 && (
            <div ref={newLesson}>
              <NewLesson
                places={places}
                section={newSection}
                onSection={setNewSection}
                hint={`${videoHint}. Up to ${rules.maxLessons} lessons and ${rules.maxTotalMegabytes / 1000} GB in one course.`}
                isFull={lessons.length >= rules.maxLessons}
                busy={busy}
                check={checkVideo}
                onStarted={setNewStarted}
                onAdd={addLesson}
              />
            </div>
          )}
        </div>

        <div className="stack">
          <div ref={settings}>
            <Card title="Lesson settings">
              {selected ? (
                <>
                  {selected.video && (
                    <LessonVideo
                      key={selected.video.uploadedAt}
                      path={`${path}/lessons/${selected.id}/video`}
                      video={selected.video}
                      canUpload={isDraft}
                    />
                  )}
                  <form id={FORM_ID} onSubmit={save}>
                    <fieldset className="plain-fieldset" disabled={!isDraft || busy}>
                      <Field
                        label="Title"
                        required
                        maxLength={100}
                        value={form.title}
                        error={errors.title}
                        onChange={(event) => change('title', event.target.value)}
                      />
                      <Select
                        label="Section"
                        options={places}
                        value={form.section}
                        error={errors.section}
                        onChange={(event) => change('section', event.target.value)}
                      />
                      <Field
                        label="Available from"
                        type="date"
                        // A saved day may stay after it has passed.
                        min={[selected.availableFrom, today()].filter(Boolean).sort()[0]}
                        max="9999-12-31"
                        hint="Optional. Leave it empty to open the lesson with the course."
                        value={form.availableFrom}
                        error={errors.availableFrom}
                        onChange={(event) => change('availableFrom', event.target.value)}
                      />
                    </fieldset>
                  </form>
                  <Switch
                    label="Free preview"
                    checked={form.freePreview}
                    disabled={course.status === 'review' || (isDraft && busy)}
                    onChange={(value) => (isDraft ? change('freePreview', value) : savePreview(value))}
                  />
                  <p className="muted small">
                    Anyone can watch this lesson on the page of your course, also without an account.
                    {isApproved && ' You can change only this switch now. It is saved at once.'}
                  </p>
                  {isDraft && (!selectedUpload || selectedUpload.state === 'failed') && (
                    <DropArea
                      text={selected.video ? 'To replace the video, drop a new one or' : 'Drop the video of this lesson or'}
                      hint={videoHint}
                      types={rules.types.map((type) => `.${type}`)}
                      upload={{ busy: false, error: selectedUpload?.error ?? '' }}
                      onFile={(file) => {
                        if (selectedUpload) queue.remove(selectedUpload.key);
                        queue.add(file, selected.id);
                      }}
                    />
                  )}
                </>
              ) : (
                <p className="muted">Add a lesson first. Then you can change it here.</p>
              )}
            </Card>
          </div>
          {isDraft && lessons.length > 1 && (
            <div className="notice-blue">
              <strong>Change the order</strong>
              <p>Drag a lesson by its handle, or use its arrows.</p>
            </div>
          )}
        </div>
      </div>

      {leaveDialog}

      {dialog?.type === 'section' && (
        <SectionDialog
          path={`${path}/sections`}
          section={dialog.section}
          onClose={() => setDialog(null)}
          onSaved={(outline) => {
            showOutline(outline);
            setDialog(null);
            setMessage('');
            setNotice(dialog.section ? 'The section is renamed' : 'The section is added');
          }}
        />
      )}

      {dialog?.type === 'remove-section' && (
        <Modal title="Remove this section?" onClose={() => setDialog(null)}>
          {lessonsOf(lessons, dialog.section).length > 0 ? (
            <p>“{dialog.section.title}” still has lessons. Move them to another section or remove them first.</p>
          ) : (
            <>
              <p>“{dialog.section.title}” will be removed. Resources of this section stay in the course.</p>
              <div className="header-actions">
                <Button variant="danger" disabled={busy} onClick={() => removeSection(dialog.section)}>
                  Yes, remove
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>
                  Keep it
                </Button>
              </div>
            </>
          )}
        </Modal>
      )}

      {dialog?.type === 'remove-lesson' && (
        <Modal title="Remove this lesson?" onClose={() => setDialog(null)}>
          <p>“{dialog.lesson.title}” and its video will be deleted. You cannot undo this.</p>
          <div className="header-actions">
            <Button variant="danger" disabled={busy} onClick={() => removeLesson(dialog.lesson)}>
              Yes, remove
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>
              Keep it
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
