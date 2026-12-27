import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import NumberGrid from '../components/NumberGrid.jsx';
import QuestionEditor from '../components/QuestionEditor.jsx';
import Select from '../components/Select.jsx';
import Switch from '../components/Switch.jsx';
import { api, errorMessage } from '../lib/api.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';

const PAGE = '/instructor/quizzes';
const FORM_ID = 'quiz-form';
const NEW_QUESTION = { text: '', options: ['', ''], correct: null };
const EMPTY = {
  course: '',
  title: '',
  passPercent: '60',
  timeLimit: '',
  isOpen: false,
  shuffle: false,
  showAnswers: true,
  questions: [NEW_QUESTION],
};

const toForm = ({ course, title, passPercent, timeLimit, isOpen, shuffle, showAnswers, questions }) => ({
  course: course?.id ?? '',
  title,
  passPercent: String(passPercent),
  timeLimit: timeLimit === null ? '' : String(timeLimit),
  isOpen,
  shuffle,
  showAnswers,
  questions,
});
const toBody = (form) => ({
  ...form,
  passPercent: Number(form.passPercent),
  timeLimit: form.timeLimit === '' ? null : Number(form.timeLimit),
});

// Writes a new quiz, or changes one. The address ends in "new" or in the id of a saved quiz.
export default function QuizEditor() {
  const { id } = useParams();
  // The rules, and for a new quiz the courses to choose from. null until loaded.
  const [data, setData] = useState(null);
  // The form as the server has it.
  const [saved, setSaved] = useState(EMPTY);
  const [form, setForm] = useState(EMPTY);
  // The index of the open question.
  const [open, setOpen] = useState(0);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // The id that the page shows already, so saving a new quiz does not load it again.
  const loadedId = useRef(null);
  const isNew = id === 'new';

  const { dialog: leaveDialog, leave } = useLeaveWarning(JSON.stringify(form) !== JSON.stringify(saved));

  const show = (quiz) => {
    const loaded = quiz ? toForm(quiz) : EMPTY;
    setSaved(loaded);
    setForm(loaded);
  };

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      const loaded = await api(id === 'new' ? PAGE : `${PAGE}/${id}`);
      loadedId.current = id;
      show(loaded.quiz);
      setOpen(0);
      setData({ rules: loaded.rules, courses: loaded.courses ?? [loaded.quiz.course] });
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

  function changeQuestions(questions, next = open) {
    change({ questions });
    // The messages belong to the numbers from before.
    if (questions.length !== form.questions.length) {
      setErrors((current) => Object.fromEntries(Object.entries(current).filter(([name]) => !name.startsWith('question'))));
    }
    setOpen(next);
  }

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const { quiz } = await api(isNew ? PAGE : `${PAGE}/${id}`, { method: isNew ? 'POST' : 'PUT', body: toBody(form) });
      show(quiz);
      setNotice('The quiz is saved');
      if (isNew) {
        loadedId.current = quiz.id;
        leave(`${PAGE}/${quiz.id}`);
      }
    } catch (error) {
      const fields = error.fields ?? {};
      setErrors(fields);
      setMessage(errorMessage(error));
      // Open the first question that has a problem.
      const wrong = form.questions.findIndex((_, index) => fields[`question-${index}`]);
      if (wrong >= 0 && !fields[`question-${open}`]) setOpen(wrong);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMessage('');
    setBusy(true);
    try {
      await api(`${PAGE}/${id}`, { method: 'DELETE' });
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
        Back to quizzes
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Quiz builder</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { rules, courses } = data;
  const { questions } = form;
  const isReady = ({ text, options, correct }) => text.trim() && options.every((one) => one.trim()) && correct !== null;
  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Quiz builder</h1>
          <p className="muted">{saved.title || 'New quiz'}</p>
        </div>
        <div className="header-actions">
          {!isNew && (
            <Button variant="secondary" disabled={busy} onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Button type="submit" form={FORM_ID} disabled={busy}>
            {busy ? 'Please wait...' : 'Save quiz'}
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
      <form id={FORM_ID} className="side-layout" onSubmit={save}>
        <Card title={`Question ${open + 1} of ${questions.length}`}>
          <NumberGrid
            count={questions.length}
            current={open}
            marked={(index) => isReady(questions[index])}
            describe={(index) => (isReady(questions[index]) ? 'complete' : 'not complete')}
            isWrong={(index) => Boolean(errors[`question-${index}`])}
            onOpen={setOpen}
          />
          <QuestionEditor
            key={open}
            question={questions[open]}
            rules={rules}
            error={errors[`question-${open}`] ?? errors.questions}
            onChange={(question) => changeQuestions(questions.with(open, question))}
          />
          <div className="header-actions question-actions">
            <Button
              variant="secondary"
              disabled={questions.length >= rules.maxQuestions}
              onClick={() => changeQuestions([...questions, NEW_QUESTION], questions.length)}
            >
              Add question
            </Button>
            <Button
              variant="text"
              disabled={questions.length === 1}
              onClick={() => changeQuestions(questions.toSpliced(open, 1), Math.max(open - 1, 0))}
            >
              Remove this question
            </Button>
          </div>
        </Card>
        <Card title="Quiz settings">
          <Select
            label="Course"
            required
            placeholder="Choose a course"
            options={courses.map(({ id: value, title }) => ({ value, label: title }))}
            disabled={!isNew}
            {...field('course')}
          />
          <Field label="Title" required minLength={3} maxLength={100} placeholder="First types" {...field('title')} />
          <Field
            label="Pass mark in percent"
            type="number"
            required
            min={1}
            max={100}
            step={1}
            hint="Every question counts 1 mark."
            {...field('passPercent')}
          />
          <Field
            label="Time limit in minutes"
            type="number"
            min={1}
            max={rules.maxMinutes}
            step={1}
            hint="Leave it empty for no limit."
            {...field('timeLimit')}
          />
          <Switch label="Open for students" checked={form.isOpen} onChange={(isOpen) => change({ isOpen })} />
          <p className="muted small">Students who have started keep the questions from before a change.</p>
          <Switch label="Shuffle questions" checked={form.shuffle} onChange={(shuffle) => change({ shuffle })} />
          <Switch
            label="Show answers after submit"
            checked={form.showAnswers}
            onChange={(showAnswers) => change({ showAnswers })}
          />
        </Card>
      </form>
      {leaveDialog}
      {deleting && (
        <Modal title="Delete this quiz?" onClose={() => setDeleting(false)}>
          <p>“{saved.title}” and its questions will be deleted. You cannot undo this.</p>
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
