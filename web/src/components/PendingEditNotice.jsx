import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';
import Button from './Button.jsx';
import Card from './Card.jsx';

// Says that new information of a published course waits for an admin, and takes it back.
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

  return (
    <Card title="Your changes wait for review" className="review-notice">
      <p className="muted">
        Sent on {momentText(course.pendingEdit.sentAt)}. The form below shows the new information. Until an admin has
        checked it, students see the old one, with the title “{course.title}”.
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
