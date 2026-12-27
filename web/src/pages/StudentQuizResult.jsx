import { CircleCheck, CircleX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { durationText } from '../lib/format.js';

function Stat({ label, value, note }) {
  return (
    <section className="card balance-card">
      <h2 className="muted small">{label}</h2>
      <p>{value}</p>
      {note && <span className="muted small">{note}</span>}
    </section>
  );
}

// One finished attempt of a quiz.
export default function StudentQuizResult() {
  const { id } = useParams();
  // { quiz, result, review }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(`/student/quiz-attempts/${id}`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <>
        <h1>Quiz result</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { quiz, result, review } = data;
  const { score, total, needed, passed, seconds } = result;
  return (
    <>
      <p>
        <Link to={`/student/learning/${quiz.course.id}`} className="text-link">
          Back to {quiz.course.title}
        </Link>
      </p>
      <div className="page-header">
        <div>
          <h1>Quiz result</h1>
          <p className="muted">{quiz.title}</p>
        </div>
        <Button variant="secondary" to={`/student/quizzes/${quiz.id}`}>
          {quiz.canStart ? 'Retake quiz' : 'All results'}
        </Button>
      </div>
      <div className="stack">
        <div className="balance-row">
          <Stat label="Score" value={`${score} / ${total}`} note={passed ? 'Passed' : 'Not passed'} />
          <Stat label="Time used" value={durationText(seconds)} />
          <Stat label="Pass mark" value={`${needed} / ${total}`} />
        </div>
        <Card title="Review your answers">
          {!review && <p className="muted">Your instructor does not show the answers of this quiz.</p>}
          {review && (
            <ul className="status-list">
              {review.map(({ text, answer, correct, isRight }, index) => (
                <li key={index}>
                  {isRight ? (
                    <CircleCheck size={20} className="lesson-done" role="img" aria-label="Right:" />
                  ) : (
                    <CircleX size={20} className="answer-wrong" role="img" aria-label="Wrong:" />
                  )}
                  <div className="resource-name">
                    <strong>{text}</strong>
                    <p className="muted small">Your answer: {answer ?? 'none'}</p>
                    {!isRight && <p className="muted small">Correct answer: {correct}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
