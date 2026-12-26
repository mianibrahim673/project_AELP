import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { dayText } from '../lib/format.js';
import Button from './Button.jsx';
import Card from './Card.jsx';

const PUBLISH = { action: 'publish', done: 'Students can find your course now' };
const STILL = 'You can still change its information, its price and which lessons are a free preview. Everything else stays as it was checked.';

// What the instructor reads about the status, and what can be done. done: the text after it worked.
function describe({ status, waitsUntil, refusal }) {
  if (status === 'draft') {
    return refusal && { title: 'An admin sent this course back', reason: refusal, text: 'Correct it, then submit it again.', actions: [] };
  }
  if (status === 'review') {
    return {
      title: 'This course is in review',
      text: 'You cannot change it now. To change it, withdraw it to a draft and submit it again later.',
      actions: [{ label: 'Withdraw to draft', action: 'withdraw', done: 'Your course is a draft again' }],
    };
  }
  if (status === 'unpublished') {
    return {
      title: 'This course is unpublished',
      text: `New students cannot find it. ${STILL}`,
      actions: [{ label: 'Publish again', ...PUBLISH }],
    };
  }
  const unpublish = { label: 'Unpublish', action: 'unpublish', done: 'New students cannot find your course any more' };
  if (waitsUntil) {
    return {
      title: `This course opens on ${dayText(waitsUntil)}`,
      text: `An admin has approved it. Students can find it from that day. ${STILL}`,
      actions: [{ label: 'Publish now', ...PUBLISH }, unpublish],
    };
  }
  return { title: 'This course is published', text: STILL, actions: [unpublish] };
}

// Shows the status of a course that is not a simple draft, with the buttons that change it.
// onChange gets the course after that, and the text to show.
export default function ReviewNotice({ course, onChange }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const notice = describe(course);
  if (!notice) return null;

  async function run({ action, done }) {
    setMessage('');
    setBusy(true);
    try {
      onChange((await api(`/instructor/courses/${course.id}/${action}`, { method: 'POST' })).course, done);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={notice.title} className="review-notice">
      {notice.reason && <p className="bio">{notice.reason}</p>}
      <p className="muted">{notice.text}</p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      {notice.actions.length > 0 && (
        <div className="header-actions">
          {notice.actions.map((one) => (
            <Button key={one.action} variant="secondary" disabled={busy} onClick={() => run(one)}>
              {one.label}
            </Button>
          ))}
        </div>
      )}
    </Card>
  );
}
