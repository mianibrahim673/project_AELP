import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DropArea from '../components/DropArea.jsx';
import LessonVideo from '../components/LessonVideo.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import Switch from '../components/Switch.jsx';
import { api, errorMessage, uploadFile } from '../lib/api.js';
import { classCourse, durationText, fileSize, momentText } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';
import { useUploadQueue } from '../lib/useUploadQueue.js';

const PAGE = '/instructor/live-classes';

const newestFirst = (a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt);

function UploadRow({ item, title, onRemove }) {
  const { name, state, progress, error } = item;
  // After the last byte the server still checks the video.
  const sending = progress < 1 ? `Uploading, ${Math.floor(progress * 100)}%` : 'Checking the video...';
  return (
    <li>
      <div className="resource-name">
        <strong>{title}</strong>
        {state === 'failed' ? (
          <p className="form-error small" role="alert">
            {name}: {error}
          </p>
        ) : (
          <p className="muted small">{state === 'waiting' ? 'Waiting for the other upload' : sending}</p>
        )}
        {state === 'sending' && <progress value={progress} max={1} aria-label={`Upload for ${title}`} />}
      </div>
      <Button variant="text" aria-label={`Stop the upload for ${title}`} onClick={onRemove}>
        {state === 'failed' ? 'Dismiss' : 'Cancel'}
      </Button>
    </li>
  );
}

function RecordingRow({ liveClass, busy, onShare, onRemove }) {
  const [isOpen, setIsOpen] = useState(false);
  const { id, title, course, group, startsAt, recording } = liveClass;
  const { duration, shared } = recording;
  return (
    <li>
      <div className="resource-name">
        <strong>{title}</strong>
        <span className="muted small table-note">
          {classCourse({ course, group })}, {momentText(startsAt)}
        </span>
        <span className="muted small table-note">
          {duration === null ? fileSize(recording.size) : durationText(duration)}
        </span>
      </div>
      {shared ? <Badge tone="green">Shared</Badge> : <Badge tone="gold">Only you</Badge>}
      <div>
        <Button variant="text" aria-expanded={isOpen} aria-label={`Watch ${title}`} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? 'Close video' : 'Watch'}
        </Button>
        <Button variant="text" disabled={busy} aria-label={`Remove the recording of ${title}`} onClick={onRemove}>
          Remove
        </Button>
      </div>
      <div className="recording-more">
        {isOpen && <LessonVideo path={`${PAGE}/${id}/recording`} video={recording} />}
        <Switch label="Share with enrolled students" checked={shared} disabled={busy} onChange={onShare} />
      </div>
    </li>
  );
}

// The recordings of the instructor's past live classes.
export default function InstructorRecordings() {
  // { recorded, others, rules }, or null until loaded.
  const [data, setData] = useState(null);
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api(`${PAGE}/recordings`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const queue = useUploadQueue({
    // Only saves a wasted upload. The server checks the real content.
    check(file) {
      const { types, maxMegabytes } = data.rules;
      if (!types.includes(file.name.split('.').at(-1).toLowerCase())) return 'Choose an MP4 video';
      if (file.size === 0) return 'This file is empty';
      return file.size > maxMegabytes * 1024 * 1024 ? `Choose a video up to ${maxMegabytes} MB` : '';
    },
    async upload(file, { target, ...options }) {
      const { liveClass } = await uploadFile(`${PAGE}/${target.id}/recording`, file, { method: 'PUT', ...options });
      setData((current) => ({
        ...current,
        recorded: [...current.recorded, liveClass].sort(newestFirst),
        others: current.others.filter(({ id }) => id !== liveClass.id),
      }));
      setNotice(`The recording of “${liveClass.title}” is uploaded. Watch it, then share it.`);
    },
  });
  const { dialog: leaveDialog } = useLeaveWarning(queue.busy);

  // Runs a change and shows how it went.
  async function run(change, done) {
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      await change();
      setNotice(done);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  }

  const share = (one, shared) =>
    run(
      async () => {
        const { liveClass } = await api(`${PAGE}/${one.id}/recording/shared`, { method: 'PUT', body: { shared } });
        setData((current) => ({
          ...current,
          recorded: current.recorded.map((other) => (other.id === liveClass.id ? liveClass : other)),
        }));
      },
      shared ? 'Your enrolled students can watch it now' : 'Only you can watch it now',
    );

  const remove = () =>
    run(async () => {
      await api(`${PAGE}/${removing.id}/recording`, { method: 'DELETE' });
      setData((current) => ({
        ...current,
        recorded: current.recorded.filter(({ id }) => id !== removing.id),
        others: [...current.others, removing].sort(newestFirst),
      }));
    }, 'The recording is removed');

  const uploading = queue.items.filter(({ state }) => state !== 'failed').map(({ target }) => target.id);
  const free = data?.others.filter(({ id }) => !uploading.includes(id)) ?? [];
  const target = free.find(({ id }) => id === chosen);

  return (
    <>
      <p>
        <Link to={PAGE} className="text-link">
          Back to live classes
        </Link>
      </p>
      <h1>Class recordings</h1>
      <p className="muted">Record the class in Google Meet or Zoom, download the video, and upload it here.</p>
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
          <Card title="Upload a recording">
            {free.length === 0 ? (
              <p className="muted">There is no past class without a recording.</p>
            ) : (
              <>
                <Select
                  label="Class"
                  placeholder="Choose a class"
                  options={free.map(({ id, title, startsAt }) => ({ value: id, label: `${title}, ${momentText(startsAt)}` }))}
                  value={target ? chosen : ''}
                  onChange={(event) => setChosen(event.target.value)}
                />
                <DropArea
                  text={target ? 'Drop a video or' : 'Choose a class first, then a video'}
                  hint={`MP4 up to ${data.rules.maxMegabytes} MB. All your recordings together up to ${data.rules.maxTotalMegabytes} MB.`}
                  types={['.mp4']}
                  upload={{ busy: false, error: '' }}
                  disabled={!target}
                  onFile={(file) => {
                    setNotice('');
                    queue.add(file, target);
                  }}
                />
              </>
            )}
          </Card>
          <Card title="Recordings">
            {data.recorded.length === 0 && queue.items.length === 0 && <p className="muted">No recordings yet.</p>}
            <ul className="status-list resource-list">
              {queue.items.map((item) => (
                <UploadRow key={item.key} item={item} title={item.target.title} onRemove={() => queue.remove(item.key)} />
              ))}
              {data.recorded.map((one) => (
                <RecordingRow
                  key={one.id}
                  liveClass={one}
                  busy={busy}
                  onShare={(shared) => share(one, shared)}
                  onRemove={() => setRemoving(one)}
                />
              ))}
            </ul>
          </Card>
        </div>
      )}
      {leaveDialog}
      {removing && (
        <Modal title="Remove this recording?" onClose={() => setRemoving(null)}>
          <p>The video of “{removing.title}” will be deleted from the website. You cannot undo this.</p>
          <div className="header-actions">
            <Button variant="danger" disabled={busy} onClick={remove}>
              Yes, remove
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>
              Keep it
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
