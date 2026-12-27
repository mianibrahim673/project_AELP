import { Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ClassQuestions from '../components/ClassQuestions.jsx';
import LessonVideo from '../components/LessonVideo.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { durationText, momentText } from '../lib/format.js';
import { openTab } from '../lib/openTab.js';
import { useNow } from '../lib/useNow.js';

// One live class for an enrolled student. The meeting opens in a new tab.
export default function StudentClass() {
  const { id } = useParams();
  // { liveClass, late }, or null until loaded. late: how far the clock of this computer is behind the server.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // The link of the meeting, after the student has joined.
  const [meetingUrl, setMeetingUrl] = useState('');
  const now = useNow();
  const path = `/student/classes/${id}`;

  const load = useCallback(async () => {
    const { liveClass, now: serverNow } = await api(path);
    setData({ liveClass, late: Date.parse(serverNow) - Date.now() });
  }, [path]);

  const open = useCallback(async () => {
    setData(null);
    setMessage('');
    setMeetingUrl('');
    try {
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [load]);

  useEffect(() => {
    open();
  }, [open]);

  async function join() {
    setMessage('');
    setBusy(true);
    try {
      await openTab(async () => {
        const { meetingUrl: link } = await api(`${path}/join`, { method: 'POST' });
        setMeetingUrl(link);
        return link;
      });
    } catch (error) {
      setMessage(errorMessage(error));
      // The instructor may have moved or cancelled the class.
      load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <>
        <h1>Live class</h1>
        <LoadState message={message} onRetry={open} />
      </>
    );
  }

  const { title, course, group, instructor, startsAt, endsAt, minutes, opensAt, joined, hasRecording } = data.liveClass;
  const time = now + data.late;
  const isOver = time >= Date.parse(endsAt);
  const isOpen = !isOver && time >= Date.parse(opensAt);
  const isLive = isOpen && time >= Date.parse(startsAt);

  return (
    <>
      <p>
        <Link to={`/student/learning/${course.id}`} className="text-link">
          Back to {course.title}
        </Link>
      </p>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {instructor}, {course.title}
            {group && `, only for your group, ${group}`}
          </p>
        </div>
        {isLive && <Badge tone="green">Live now</Badge>}
      </div>
      <div className="stack">
        {hasRecording && (
          <Card title="Recording" className="lesson-player">
            <LessonVideo path={`${path}/recording`} title={title} />
          </Card>
        )}
        <div className={isOver || isOpen ? 'side-layout' : undefined}>
          <Card title={momentText(startsAt)} className="class-stage">
            <span className="role-icon">
              <Video size={20} aria-hidden="true" />
            </span>
            <p className="muted">{durationText(minutes * 60)}, Pakistan time</p>
            {isOver && <p>{joined || meetingUrl ? 'This class has ended. You joined it.' : 'This class has ended.'}</p>}
            {!isOver && !isOpen && <p>You can join from {momentText(opensAt)}. Keep this page open, and the button appears.</p>}
            {isOpen && (
              <>
                <p>The class is a video meeting on another website. It opens in a new tab.</p>
                <Button disabled={busy} onClick={join}>
                  {joined || meetingUrl ? 'Join again' : 'Join class'}
                </Button>
              </>
            )}
            {isOpen && meetingUrl && (
              <p className="small">
                No new tab?{' '}
                <a className="text-link" href={meetingUrl} target="_blank" rel="noopener noreferrer">
                  Open the meeting here
                </a>
              </p>
            )}
            {message && (
              <p className="form-error" role="alert">
                {message}
              </p>
            )}
          </Card>
          {(isOver || isOpen) && <ClassQuestions path={path} isOpen={isOpen} />}
        </div>
      </div>
    </>
  );
}
