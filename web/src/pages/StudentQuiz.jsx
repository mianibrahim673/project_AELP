import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import QuizRun from '../components/QuizRun.jsx';
import { api, errorMessage } from '../lib/api.js';
import { durationText, momentText } from '../lib/format.js';

// A quiz for an enrolled student: what to know before the start, and then the questions.
export default function StudentQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();
  // { quiz, attempt, results }, or null until loaded. attempt: the running one, or null.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const path = `/student/quizzes/${id}`;

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(path));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  async function start() {
    setMessage('');
    setBusy(true);
    try {
      const { attempt } = await api(`${path}/attempts`, { method: 'POST' });
      setData((current) => ({ ...current, attempt }));
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <>
        <h1>Quiz</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { quiz, attempt, results } = data;
  const { title, course, questions, passPercent, timeLimit, canStart, isOpen, maxAttempts } = quiz;
  const back = (
    <p>
      <Link to={`/student/learning/${course.id}`} className="text-link">
        Back to {course.title}
      </Link>
    </p>
  );

  if (attempt) {
    return (
      <>
        {back}
        <QuizRun
          key={attempt.id}
          title={title}
          attempt={attempt}
          onDone={() => navigate(`/student/quiz-results/${attempt.id}`, { replace: true })}
        />
      </>
    );
  }

  return (
    <>
      {back}
      <h1>{title}</h1>
      <p className="muted">{course.title}</p>
      <div className="stack">
        <Card title="Before you start">
          <ul>
            <li>
              {questions} {questions === 1 ? 'question' : 'questions'}, 1 mark each. Every question has one correct answer.
            </li>
            <li>You pass with {passPercent}% of the marks.</li>
            <li>
              {timeLimit
                ? `You have ${durationText(timeLimit * 60)}. The time also runs when you close this page.`
                : 'There is no time limit.'}
            </li>
            <li>You can take this quiz up to {maxAttempts} times.</li>
          </ul>
          {message && (
            <p className="form-error" role="alert">
              {message}
            </p>
          )}
          {canStart ? (
            <Button disabled={busy} onClick={start}>
              {results.length > 0 ? 'Retake quiz' : 'Start quiz'}
            </Button>
          ) : (
            <p>{isOpen ? 'You have used all your tries.' : 'This quiz is closed now.'}</p>
          )}
        </Card>
        {results.length > 0 && (
          <Card title="Your results">
            <ul className="status-list">
              {results.map(({ id: key, score, total, passed, submittedAt }) => (
                <li key={key}>
                  <div>
                    <strong>
                      {score} / {total}
                    </strong>
                    <p className="muted small">{momentText(submittedAt)}</p>
                  </div>
                  <div className="header-actions">
                    <Badge tone={passed ? 'green' : 'red'}>{passed ? 'Passed' : 'Not passed'}</Badge>
                    <Button
                      variant="text"
                      to={`/student/quiz-results/${key}`}
                      aria-label={`Details of the result from ${momentText(submittedAt)}`}
                    >
                      Details
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
