import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { clockText } from '../lib/format.js';
import { useNow } from '../lib/useNow.js';
import Badge from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Modal from './Modal.jsx';
import NumberGrid from './NumberGrid.jsx';

// A running attempt of a quiz. Every answer is saved at once. onDone runs after the quiz is finished.
export default function QuizRun({ title, attempt, onDone }) {
  const { id, questions, endsAt } = attempt;
  const [answers, setAnswers] = useState(attempt.answers);
  // The index of the open question. It starts at the first one without an answer.
  const [open, setOpen] = useState(() => Math.max(attempt.answers.indexOf(null), 0));
  const [message, setMessage] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  // How far the clock of this computer is behind the server.
  const [late] = useState(() => Date.parse(attempt.now) - Date.now());
  // The last request, so an older answer never arrives after a newer one.
  const sending = useRef(Promise.resolve());
  const timeUp = useRef(false);
  const now = useNow(1000) + late;
  const left = endsAt && Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000));
  const path = `/student/quiz-attempts/${id}`;

  // Always sends all answers, so the next request also repairs one that failed.
  function choose(option) {
    const next = answers.with(open, option);
    setAnswers(next);
    sending.current = sending.current.then(async () => {
      try {
        // keepalive: also when the student closes the page right after the click.
        await api(path, { method: 'PUT', body: { answers: next }, keepalive: true });
        setMessage('');
      } catch (error) {
        if (error.code === 'QUIZ_FINISHED') onDone();
        else setMessage(`Your last answer is not saved. ${errorMessage(error)}`);
      }
    });
  }

  async function submit() {
    setBusy(true);
    setMessage('');
    await sending.current;
    try {
      await api(`${path}/submit`, { method: 'POST', body: { answers } });
      onDone();
    } catch (error) {
      setMessage(errorMessage(error));
      setAsking(false);
      setBusy(false);
    }
  }

  // The server ends the quiz by itself. This only brings the student to the result.
  useEffect(() => {
    if (left !== 0 || timeUp.current) return;
    timeUp.current = true;
    submit();
  });

  const { text, options } = questions[open];
  const missing = answers.filter((answer) => answer === null).length;
  const isLast = open === questions.length - 1;
  const isOver = busy || left === 0;
  let timeTone = 'blue';
  if (left !== null && left <= 60) timeTone = 'red';

  return (
    <>
      <h1>{title}</h1>
      <p className="muted">
        Question {open + 1} of {questions.length}. Your answers save as you go.
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="side-layout">
        <Card>
          <div className="quiz-top">
            <Badge tone={timeTone}>{left === null ? 'No time limit' : `${clockText(left)} left`}</Badge>
            <span className="muted small">1 mark</span>
          </div>
          <div className="progress-line">
            <progress max={questions.length} value={questions.length - missing} aria-label="Answered questions" />
          </div>
          <fieldset key={open} className="plain-fieldset" disabled={isOver}>
            <legend className="question-text">{text}</legend>
            {options.map((option, index) => (
              <label key={option} className="answer">
                <input type="radio" name="answer" checked={answers[open] === index} onChange={() => choose(index)} />
                {option}
              </label>
            ))}
          </fieldset>
          <div className="header-actions">
            {open > 0 && (
              <Button variant="secondary" onClick={() => setOpen(open - 1)}>
                Back
              </Button>
            )}
            {!isLast && (
              <Button variant={answers[open] === null ? 'secondary' : 'primary'} onClick={() => setOpen(open + 1)}>
                {answers[open] === null ? 'Skip' : 'Next question'}
              </Button>
            )}
          </div>
        </Card>
        <Card title="Questions">
          <NumberGrid
            count={questions.length}
            current={open}
            marked={(index) => answers[index] !== null}
            describe={(index) => (answers[index] === null ? 'not answered' : 'answered')}
            onOpen={setOpen}
          />
          <p className="muted small">Blue questions are answered.</p>
          <Button disabled={isOver} onClick={() => setAsking(true)}>
            {busy ? 'Please wait...' : 'Submit quiz'}
          </Button>
        </Card>
      </div>
      {asking && (
        <Modal title="Submit this quiz?" onClose={() => setAsking(false)}>
          <p>
            {missing === 0 && 'You have answered every question. '}
            {missing > 0 && `${missing} of ${questions.length} questions have no answer yet. `}
            You cannot change your answers after this.
          </p>
          <div className="header-actions">
            <Button disabled={isOver} onClick={submit}>
              Yes, submit
            </Button>
            <Button variant="secondary" disabled={isOver} onClick={() => setAsking(false)}>
              Keep working
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
