import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import QuestionList from '../components/QuestionList.jsx';
import { api, errorMessage } from '../lib/api.js';
import { durationText, momentText } from '../lib/format.js';
import { useNow } from '../lib/useNow.js';
import { usePolling } from '../lib/usePolling.js';

// One live class for its instructor, with the questions of the students.
export default function InstructorClass() {
  const { id } = useParams();
  const path = `/instructor/live-classes/${id}/questions`;
  // { liveClass, questions }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const load = useCallback(async () => {
    try {
      setData(await api(path));
      setMessage('');
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);
  usePolling(load, Boolean(data) && now < Date.parse(data.liveClass.endsAt));

  async function change(question, options) {
    setMessage('');
    setBusy(true);
    try {
      const { questions } = await api(`${path}/${question.id}`, options);
      setData((current) => ({ ...current, questions }));
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <p>
      <Link to="/instructor/live-classes" className="text-link">
        Back to live classes
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Live class</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { liveClass, questions } = data;
  const buttons = (question) => (
    <div>
      <Button
        variant="text"
        disabled={busy}
        aria-label={`${question.isAnswered ? 'Mark as not answered' : 'Mark as answered'}: ${question.text}`}
        onClick={() => change(question, { method: 'PUT', body: { isAnswered: !question.isAnswered } })}
      >
        {question.isAnswered ? 'Mark as not answered' : 'Mark as answered'}
      </Button>
      <Button
        variant="text"
        disabled={busy}
        aria-label={`Remove: ${question.text}`}
        onClick={() => change(question, { method: 'DELETE' })}
      >
        Remove
      </Button>
    </div>
  );
  const waiting = questions.filter(({ isAnswered }) => !isAnswered);
  const answered = questions.filter(({ isAnswered }) => isAnswered);

  return (
    <>
      {back}
      <h1>{liveClass.title}</h1>
      <p className="muted">
        {liveClass.course?.title ?? 'Deleted course'}, {momentText(liveClass.startsAt)}, {durationText(liveClass.minutes * 60)}
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="stack">
        <Card title={`Questions to answer (${waiting.length})`}>
          {waiting.length === 0 && (
            <p className="muted">Questions of your students appear here during the class. The page looks for new ones by itself.</p>
          )}
          <QuestionList questions={waiting}>{buttons}</QuestionList>
        </Card>
        {answered.length > 0 && (
          <Card title={`Answered (${answered.length})`}>
            <QuestionList questions={answered}>{buttons}</QuestionList>
          </Card>
        )}
      </div>
    </>
  );
}
