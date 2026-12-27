import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import DownloadLink from '../components/DownloadLink.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { clockTime, momentText } from '../lib/format.js';
import { useNow } from '../lib/useNow.js';
import { usePolling } from '../lib/usePolling.js';

const STATUSES = {
  present: { label: 'Present', tone: 'green' },
  late: { label: 'Late', tone: 'gold' },
  absent: { label: 'Absent', tone: 'red' },
  waiting: { label: 'Not joined yet', tone: 'neutral' },
};

// Who came to one live class, for its instructor.
export default function InstructorAttendance() {
  const { id } = useParams();
  const path = `/instructor/live-classes/${id}/attendance`;
  // { liveClass, hasEnded, lateAfterMinutes, students }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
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
  // Until the server says that the class has ended, so the last answer has who was absent.
  const isNear = data && now >= Date.parse(data.liveClass.startsAt) - 60 * 60_000;
  usePolling(load, Boolean(isNear && !data.hasEnded));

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
        <h1>Attendance report</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { liveClass, hasEnded, lateAfterMinutes, students } = data;
  const count = (status) => students.filter((student) => student.status === status).length;
  const late = count('late');
  const missing = hasEnded ? 'absent' : 'waiting';
  const stats = [
    ['Joined', `${count('present') + late} of ${students.length}`],
    ['Late', late],
    [STATUSES[missing].label, count(missing)],
  ];

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Attendance report</h1>
          <p className="muted">
            {liveClass.title}, {liveClass.course?.title ?? 'Deleted course'}, {momentText(liveClass.startsAt)}
          </p>
        </div>
        {students.length > 0 && (
          <DownloadLink path={`${path}.csv`} variant="secondary">
            Export CSV
          </DownloadLink>
        )}
      </div>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="stack">
        <div className="balance-row">
          {stats.map(([label, value]) => (
            <section key={label} className="card balance-card">
              <h2 className="muted small">{label}</h2>
              <p>{value}</p>
            </section>
          ))}
        </div>
        {students.length === 0 ? (
          <Card title="No students">
            <p className="muted">Nobody was enrolled in this course when the class started.</p>
          </Card>
        ) : (
          <div className="card table-card">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map(({ id: studentId, name, joinedAt, status }) => (
                  <tr key={studentId}>
                    <td>{name}</td>
                    <td>{joinedAt ? clockTime(joinedAt) : ''}</td>
                    <td>
                      <Badge tone={STATUSES[status].tone}>{STATUSES[status].label}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">
          The time is the first click on &quot;Join class&quot; on this website, in Pakistan time. More than {lateAfterMinutes}{' '}
          minutes after the start is late. The website does not know how long a student stayed in the meeting.
        </p>
      </div>
    </>
  );
}
