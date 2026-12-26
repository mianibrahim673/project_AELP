import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import Card from './Card.jsx';

// Says why a course that is not a draft cannot be changed, and takes it back from review.
// onChange gets the course after that.
export default function ReviewNotice({ course, onChange }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (course.status === 'draft') return null;
  if (course.status === 'published') {
    return (
      <Card title="This course is published" className="review-notice">
        <p className="muted">
          You can still change its information and its price. The cover, lessons and files stay as they were checked.
        </p>
      </Card>
    );
  }

  async function withdraw() {
    setMessage('');
    setBusy(true);
    try {
      onChange((await api(`/instructor/courses/${course.id}/withdraw`, { method: 'POST' })).course);
    } catch (error) {
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Card title="This course is in review" className="review-notice">
      <p className="muted">You cannot change it now. To change it, withdraw it to a draft and submit it again later.</p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <Button variant="secondary" disabled={busy} onClick={withdraw}>
        {busy ? 'Please wait...' : 'Withdraw to draft'}
      </Button>
    </Card>
  );
}
