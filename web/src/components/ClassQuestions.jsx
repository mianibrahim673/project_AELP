import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { newRequestId } from '../lib/requestId.js';
import { usePolling } from '../lib/usePolling.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import LoadState from './LoadState.jsx';
import QuestionList from './QuestionList.jsx';
import TextArea from './TextArea.jsx';

// The questions of a live class for a student. path: the address of the class. isOpen: whether the
// class is open, so the student can ask.
export default function ClassQuestions({ path, isOpen }) {
  // null until loaded.
  const [questions, setQuestions] = useState(null);
  const [loadMessage, setLoadMessage] = useState('');
  const [text, setText] = useState('');
  const [requestId, setRequestId] = useState(newRequestId);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setQuestions((await api(`${path}/questions`)).questions);
      setLoadMessage('');
    } catch (problem) {
      setLoadMessage(errorMessage(problem));
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);
  usePolling(load, isOpen);

  async function ask(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api(`${path}/questions`, { method: 'POST', body: { text, requestId } });
      setQuestions(result.questions);
      setText('');
      setRequestId(newRequestId());
    } catch (problem) {
      setError(problem.fields?.text ?? errorMessage(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Questions">
      {!questions && <LoadState message={loadMessage} onRetry={load} />}
      {questions?.length === 0 && (
        <p className="muted">{isOpen ? 'No questions yet. Ask the first one.' : 'Nobody asked a question.'}</p>
      )}
      {questions && <QuestionList questions={questions} />}
      {questions && loadMessage && (
        <p className="form-error small" role="alert">
          New questions could not be loaded. {loadMessage}
        </p>
      )}
      {isOpen && (
        <form onSubmit={ask}>
          <TextArea
            label="Your question"
            rows={3}
            required
            minLength={3}
            maxLength={500}
            hint="Your instructor and the students of this course can read it, with your name."
            value={text}
            error={error}
            onChange={(event) => setText(event.target.value)}
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Please wait...' : 'Ask'}
          </Button>
        </form>
      )}
    </Card>
  );
}
