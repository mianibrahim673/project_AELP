import { useCallback, useEffect, useState } from 'react';
import { Video } from 'lucide-react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LiveClassForm from '../components/LiveClassForm.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import { api, errorMessage } from '../lib/api.js';
import { durationText, momentText } from '../lib/format.js';
import { useNow } from '../lib/useNow.js';

const PAGE = '/instructor/live-classes';

const courseTitle = ({ course }) => course?.title ?? 'Deleted course';

function ClassRow({ liveClass, children }) {
  const { title, startsAt, minutes } = liveClass;
  return (
    <li>
      <span className="role-icon">
        <Video size={20} aria-hidden="true" />
      </span>
      <div className="resource-name">
        <strong>{title}</strong>
        <span className="muted small table-note">{courseTitle(liveClass)}</span>
        <span className="muted small table-note">
          {momentText(startsAt)}, {durationText(minutes * 60)}
        </span>
      </div>
      <div className="header-actions">{children}</div>
    </li>
  );
}

// The pages of a class that is open or has ended.
function ClassLinks({ liveClass: { id, title } }) {
  return (
    <>
      <Button variant="text" to={`${PAGE}/${id}`} aria-label={`Questions in ${title}`}>
        Questions
      </Button>
      <Button variant="text" to={`${PAGE}/${id}/attendance`} aria-label={`Attendance of ${title}`}>
        Attendance
      </Button>
    </>
  );
}

function CancelDialog({ liveClass, onClose, onCancelled }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setMessage('');
    setBusy(true);
    try {
      await api(`${PAGE}/${liveClass.id}`, { method: 'DELETE' });
      onCancelled();
    } catch (error) {
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Modal title="Cancel this class?" onClose={onClose}>
      <p>
        “{liveClass.title}” on {momentText(liveClass.startsAt)} will be removed. You cannot undo this.
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="header-actions">
        <Button variant="danger" disabled={busy} onClick={cancel}>
          {busy ? 'Please wait...' : 'Cancel class'}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Keep it
        </Button>
      </div>
    </Modal>
  );
}

export default function InstructorLiveClasses() {
  // { classes, courses, rules }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  // What the form shows. A new number gives it a new key, so it starts fresh.
  const [open, setOpen] = useState({ number: 0, liveClass: null });
  const [cancelling, setCancelling] = useState(null);
  // So "Start" appears, and an ended class moves down, without a reload.
  const now = useNow();

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api(PAGE));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const show = (liveClass) => setOpen(({ number }) => ({ number: number + 1, liveClass }));

  async function finish(text) {
    setCancelling(null);
    setNotice(text);
    show(null);
    await load();
  }

  const hasEnded = ({ endsAt }) => Date.parse(endsAt) <= now;
  const coming = data?.classes.filter((one) => !hasEnded(one)) ?? [];
  // The last one first, also when a class ended while the page was open.
  const past = (data?.classes.filter(hasEnded) ?? []).sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Live classes</h1>
          <p className="muted">Plan a class at a fixed time. All times are in Pakistan time.</p>
        </div>
        <Button variant="secondary" to={`${PAGE}/recordings`}>
          Recordings
        </Button>
      </div>
      {data && message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>

      {!data && <LoadState message={message} onRetry={load} />}
      {data && (
        <div className="work-layout">
          {data.courses.length > 0 ? (
            <LiveClassForm
              key={open.number}
              liveClass={open.liveClass}
              courses={data.courses}
              rules={data.rules}
              onDone={finish}
              onStop={() => show(null)}
            />
          ) : (
            <Card title="Create a course first">
              <p className="muted">A live class belongs to one of your courses, and you have none yet.</p>
              <Button to="/instructor/courses/new">Create course</Button>
            </Card>
          )}

          <Card title="Upcoming classes">
            {coming.length === 0 && <p className="muted">No classes are planned.</p>}
            <ul className="status-list">
              {coming.map((one) => {
                const wait = Date.parse(one.startsAt) - now;
                const started = wait <= 0;
                return (
                  <ClassRow key={one.id} liveClass={one}>
                    {started && <Badge tone="green">Live now</Badge>}
                    {wait <= data.rules.joinEarlyMinutes * 60_000 && (
                      <a
                        className="text-link"
                        href={one.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Start ${one.title}, opens the meeting in a new tab`}
                      >
                        Start
                      </a>
                    )}
                    {wait <= data.rules.joinEarlyMinutes * 60_000 && <ClassLinks liveClass={one} />}
                    {!started && (
                      <>
                        <Button
                          variant="text"
                          aria-label={`Edit ${one.title}`}
                          onClick={() => {
                            setNotice('');
                            show(one);
                          }}
                        >
                          Edit
                        </Button>
                        <Button variant="text" aria-label={`Cancel ${one.title}`} onClick={() => setCancelling(one)}>
                          Cancel
                        </Button>
                      </>
                    )}
                  </ClassRow>
                );
              })}
            </ul>
            {past.length > 0 && (
              <>
                <h2 className="portfolio-title">Past classes</h2>
                <ul className="status-list">
                  {past.map((one) => (
                    <ClassRow key={one.id} liveClass={one}>
                      <ClassLinks liveClass={one} />
                    </ClassRow>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      )}
      {cancelling && (
        <CancelDialog
          liveClass={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={() => finish('The class is cancelled')}
        />
      )}
    </>
  );
}
