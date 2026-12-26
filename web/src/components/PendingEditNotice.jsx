import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';
import Button from './Button.jsx';
import Card from './Card.jsx';

// Says that new information of a published course waits for an admin or was sent back, and removes it.
// onChange gets the course after that.
export default function PendingEditNotice({ course, onChange }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function takeBack() {
    setMessage('');
    setBusy(true);
    try {
      onChange((await api(`/instructor/courses/${course.id}/pending-edit`, { method: 'DELETE' })).course);
    } catch (error) {
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  const { refusal, sentAt } = course.pendingEdit;

  return (
    <Card title={refusal ? 'Your changes were sent back' : 'Your changes wait for review'} className="review-notice">
      {refusal && <p className="bio">{refusal}</p>}
      <p className="muted">
        {refusal
          ? 'Correct the form below and send it again.'
          : `Sent on ${momentText(sentAt)}. The form below shows the new information.`}{' '}
        Until an admin approves it, the course keeps its old information, with the title “{course.title}”.
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <Button variant="secondary" disabled={busy} onClick={takeBack}>
        {busy ? 'Please wait...' : 'Take back changes'}
      </Button>
    </Card>
  );
}
